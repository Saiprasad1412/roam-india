import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID,randomBytes} from 'node:crypto'
import pg from 'pg'
import {groupWaitlist,waitlistArgs} from './modules/groupWaitlist.js'

test('waitlist rejects arbitrary controls, excess quantities and unsafe IDs',()=>{
 const id=randomUUID()
 assert.deepEqual(waitlistArgs(true,{},null),['history',null,null])
 assert.deepEqual(waitlistArgs(false,{},{action:'join',id,seats:1}),['join',id,1])
 assert.deepEqual(waitlistArgs(false,{},{action:'next',id,seats:1}),['next',id,1])
 assert.deepEqual(waitlistArgs(false,{},{action:'remove',id}),['remove',id,null])
 for(const input of [{action:'join',id,seats:0},{action:'join',id,seats:2},{action:'join',id,seats:13},{action:'join',id,seats:1.5},{action:'join',id,seats:'1'},{action:'join',id,seats:1,owner:'other'},{action:'remove',id,seats:1},{action:'reserve',id},{action:'join',id:'bad',seats:1}])assert.equal(waitlistArgs(false,{},input),undefined)
 assert.equal(waitlistArgs(true,{owner:id},null),undefined)
})
test('private waitlist observes availability without holding or reserving; owner isolation and removal (local rollback)',{skip:process.env.RUN_DB_TESTS!=='1'||!process.env.ROAM_TEST_PROVISIONER_PASSWORD},async()=>{
 const fixturePool=new pg.Pool({host:'127.0.0.1',port:55432,database:'travel_local',user:'travel_provisioner',password:process.env.ROAM_TEST_PROVISIONER_PASSWORD,max:1})
 const db=await fixturePool.connect()
 try{
  assert.deepEqual((await db.query('SELECT current_database() AS database,inet_server_port() AS port,inet_server_addr()::text AS host,current_user AS role')).rows,[{database:'travel_local',port:55432,host:'127.0.0.1/32',role:'travel_provisioner'}])
  await db.query('BEGIN')
  async function actor(){const id=randomUUID(),token=randomBytes(32)
   await db.query("INSERT INTO users(id,email,display_name,password_hash,role) VALUES($1,$2,'Local waitlist rollback QA','disabled','customer')",[id,id+'@example.invalid'])
   await db.query("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval '1 hour')",[token,id])
   return {id,token}
  }
  const a=await actor(),b=await actor(),c=await actor()
  const batches=[randomUUID(),randomUUID(),randomUUID()]
  for(let i=0;i<batches.length;i++)await db.query("INSERT INTO demo_departures(id,slug,departure,capacity,active,is_public,demo,group_batch,group_price,group_cutoff) VALUES($1,'coffee-walk',$2::date,2,true,true,true,true,5999,$2::date-2)",[batches[i],'2099-01-'+String(25+i)])
  await db.query('SET LOCAL ROLE travel_app')
  assert.deepEqual((await db.query("SELECT current_user AS role,has_table_privilege(current_user,'demo_group_waitlists','SELECT') AS direct_read")).rows,[{role:'travel_app',direct_read:false}])
  async function action(user:typeof a,op:string,id:string|null=null,seats:number|null=null,key:string|null=null){return (await db.query('SELECT demo_group_action($1,$2,$3,$4,$5,$6) AS result',[user.id,user.token,op,id,seats,key])).rows[0].result}
  const wait=(user:typeof a,body:object|null=null)=>groupWaitlist(db,user.id,user.token,!body,{},body)
  async function hold(user:typeof a,batch:string,seats:number){const out=await action(user,'hold',batch,seats,randomUUID());assert.equal(out.status,200);return out.items[0].id as string}
  assert.equal((await wait(b,{action:'join',id:batches[0],seats:1})).status,409)
  const held=await hold(a,batches[0],1);await hold(c,batches[0],1)
  assert.equal((await wait(a,{action:'join',id:batches[0],seats:1})).status,409)
  const joined=await wait(b,{action:'join',id:batches[0],seats:1})
  assert.equal(joined.status,200);assert.equal(joined.items.length,1);assert.equal(joined.items[0].status,'Waiting');assert.equal(joined.items[0].remaining,0)
  const id=joined.items[0].id
  assert.equal((await wait(b,{action:'join',id:batches[0],seats:1})).items[0].id,id)
  assert.equal((await wait(b,{action:'join',id:batches[0],seats:2})).status,400)
  assert.equal((await wait(a)).items.length,0)
  assert.equal((await wait(a,{action:'remove',id})).status,404)
  assert.equal((await action(b,'history')).items.length,0)
  assert.equal((await action(a,'cancel',held)).status,200)
  assert.equal((await wait(b)).items[0].status,'Seats available');assert.equal((await wait(b)).items[0].remaining,1)
  assert.equal((await action(b,'history')).items.length,0)
  const manual=await hold(b,batches[0],1)
  assert.equal((await wait(b)).items[0].status,'Already held/reserved')
  assert.equal((await action(b,'history')).items[0].id,manual)
  assert.equal((await wait(b,{action:'remove',id})).items[0].status,'Removed')
  assert.equal((await wait(b,{action:'remove',id})).items[0].status,'Removed')
  for(const batch of batches.slice(1)){await hold(a,batch,1);await hold(c,batch,1);assert.equal((await wait(b,{action:'join',id:batch,seats:1})).status,200)}
  await db.query('RESET ROLE')
  await db.query("UPDATE demo_departures SET departure='2099-02-01',group_cutoff='2099-01-30' WHERE id=$1",[batches[1]])
  await db.query("UPDATE demo_departures SET group_cancelled_at=clock_timestamp() WHERE id=$1",[batches[2]])
  await db.query('SET LOCAL ROLE travel_app')
  await db.query('RESET ROLE')
  await db.query("INSERT INTO demo_group_waitlists(departure_id,owner_id,slug,title,date_snapshot,seats,created_at,removed_at) SELECT $1,$2,'coffee-walk','Synthetic history','2099-01-25',1,clock_timestamp()+interval '1 day',clock_timestamp()+interval '1 day' FROM generate_series(1,105)",[batches[0],b.id])
  await db.query('SET LOCAL ROLE travel_app')
  const history=await wait(b)
  assert.equal(history.items.length,100)
  assert.equal(history.items.find((w:any)=>w.departure_id===batches[1]).status,'Date changed')
  assert.equal(history.items.find((w:any)=>w.departure_id===batches[2]).status,'Closed')
  assert.equal((await groupWaitlist(db,b.id,randomBytes(32),true,{},null)).status,403)
 }finally{await db.query('ROLLBACK');db.release();await fixturePool.end()}
})


test('solo advance, duplicate holds, cancelled payment, full batch interest and observed next departure (rollback)',{skip:process.env.RUN_DB_TESTS!=='1'||!process.env.ROAM_TEST_PROVISIONER_PASSWORD},async()=>{
 const fixturePool=new pg.Pool({host:'127.0.0.1',port:55432,database:'travel_local',user:'travel_provisioner',password:process.env.ROAM_TEST_PROVISIONER_PASSWORD,max:1})
 const db=await fixturePool.connect()
 try{
  assert.deepEqual((await db.query('SELECT current_database() AS database,inet_server_port() AS port,current_user AS role')).rows,[{database:'travel_local',port:55432,role:'travel_provisioner'}])
  await db.query('BEGIN')
  const slug='qa-solo-'+randomUUID()
  await db.query("INSERT INTO catalog_packages(slug,destination,operator_slug,title,days,price_inr,pickup,inclusions,exclusions,stay,meals,transport,guide,position_no,status,is_public,demo) SELECT $1,destination,operator_slug,'Synthetic local QA only',days,price_inr,pickup,inclusions,exclusions,stay,meals,transport,guide,999,'published',true,true FROM catalog_packages WHERE slug='coffee-walk'",[slug])
  async function actor(){const id=randomUUID(),token=randomBytes(32);await db.query("INSERT INTO users(id,email,display_name,password_hash,role) VALUES($1,$2,'Solo rollback QA','disabled','customer')",[id,id+'@example.invalid']);await db.query("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval '1 hour')",[token,id]);return {id,token}}
  const first=await actor(),other=await actor()
  const batch=randomUUID(),later=randomUUID(),cheap=randomUUID()
  await db.query("INSERT INTO demo_departures(id,slug,departure,capacity,active,is_public,demo,group_batch,group_price,group_cutoff) VALUES($1,$2,'2099-03-10',1,true,true,true,true,7001,'2099-03-08'),($3,$2,'2099-03-09',1,true,true,true,true,500,'2099-03-07')",[batch,slug,cheap])
  await db.query('SET LOCAL ROLE travel_app')
  const action=async(a:typeof first,op:string,id:string|null=null,seats:number|null=null,key:string|null=null)=>(await db.query('SELECT demo_group_action($1,$2,$3,$4,$5,$6) AS result',[a.id,a.token,op,id,seats,key])).rows[0].result
  const state=async(id:string)=>(await db.query('SELECT * FROM public_group_departures WHERE id=$1',[id])).rows[0]
  const nonce=randomUUID(),h=await action(first,'hold',batch,1,nonce),id=h.items[0].id
  assert.equal(h.items[0].advance_due,2000);assert.equal((await state(batch)).remaining,0)
  assert.equal((await action(first,'hold',batch,1,randomUUID())).items[0].id,id)
  assert.equal((await action(first,'hold',batch,2,randomUUID())).status,400)
  assert.equal((await action(other,'hold',batch,1,randomUUID())).status,409)
  assert.equal((await action(other,'pay_success',id)).status,404)
  assert.equal((await action(first,'reserve',id)).status,409)
  assert.equal((await action(first,'pay_failure',id)).status,200)
  assert.equal((await state(batch)).remaining,1)
  assert.equal((await action(first,'pay_success',id)).status,409)
  const retry=(await action(first,'hold',batch,1,randomUUID())).items[0].id
  const paid=await action(first,'pay_success',retry)
  assert.equal(paid.items[0].advance_paid,2000);assert.equal(paid.items[0].balance,5001)
  assert.equal((await action(first,'pay_success',retry)).items[0].id,retry)
  assert.equal((await action(first,'pay_failure',retry)).status,409)
  assert.equal((await state(batch)).state,'Confirmed')
  assert.equal((await action(other,'hold',batch,1,randomUUID())).status,409)
  const opt=await groupWaitlist(db,other.id,other.token,false,{},{action:'next',id:batch,seats:1})
  assert.equal(opt.status,200);assert.equal(opt.items[0].next_route,true);assert.equal(opt.items[0].observed_departure,null)
  assert.equal((await groupWaitlist(db,other.id,other.token,false,{},{action:'next',id:batch,seats:1})).items[0].id,opt.items[0].id)
  await db.query('RESET ROLE')
  await db.query("INSERT INTO demo_departures(id,slug,departure,capacity,active,is_public,demo,group_batch,group_price,group_cutoff) VALUES($1,$2,'2099-03-12',1,true,true,true,true,7000,'2099-03-10')",[later,slug])
  // Admin publication creates the persistent in-app notice without needing a customer read.
  assert.equal((await db.query("SELECT count(*)::int AS n FROM customer_notices WHERE waitlist_id=$1 AND kind='waitlist_available'",[opt.items[0].id])).rows[0].n,1)
  await db.query('SET LOCAL ROLE travel_app')
  assert.equal((await groupWaitlist(db,other.id,other.token,true,{},null)).items[0].observed_departure,later)
  assert.equal((await action(other,'history')).items.length,0)
  const small=await action(other,'hold',cheap,1,randomUUID());assert.equal(small.items[0].advance_due,500)
  assert.equal((await action(other,'pay_success',small.items[0].id)).items[0].balance,0)
  const equal=await action(other,'hold',later,1,randomUUID());assert.equal(equal.items[0].advance_due,1000)
  await db.query('RESET ROLE')
  await db.query("UPDATE demo_group_reservations SET held_until=clock_timestamp()-interval '1 minute' WHERE id=$1",[equal.items[0].id])
  await db.query('SET LOCAL ROLE travel_app')
  assert.equal((await action(other,'pay_success',equal.items[0].id)).status,409)
  assert.equal((await state(later)).remaining,1)
 }finally{await db.query('ROLLBACK');db.release();await fixturePool.end()}
})


test('concurrent last-seat requests serialize and one wins (isolated synthetic exact cleanup)',{skip:process.env.RUN_SOLO_RACE_TEST!=='1'||!process.env.ROAM_TEST_PROVISIONER_PASSWORD},async()=>{
 const fixturePool=new pg.Pool({host:'127.0.0.1',port:55432,database:'travel_local',user:'travel_provisioner',password:process.env.ROAM_TEST_PROVISIONER_PASSWORD,max:3})
 const db=await fixturePool.connect(),slug='qa-solo-race-'+randomUUID(),batch=randomUUID(),actors=Array.from({length:2},()=>({id:randomUUID(),token:randomBytes(32)}))
 let committed=false
 try{
  assert.deepEqual((await db.query('SELECT current_database() AS database,inet_server_port() AS port,current_user AS role')).rows,[{database:'travel_local',port:55432,role:'travel_provisioner'}])
  await db.query('BEGIN')
  await db.query("INSERT INTO catalog_packages(slug,destination,operator_slug,title,days,price_inr,pickup,inclusions,exclusions,stay,meals,transport,guide,position_no,status,is_public,demo) SELECT $1,destination,operator_slug,'Synthetic local race QA only',days,price_inr,pickup,inclusions,exclusions,stay,meals,transport,guide,999,'published',true,true FROM catalog_packages WHERE slug='coffee-walk'",[slug])
  for(const a of actors){await db.query("INSERT INTO users(id,email,display_name,password_hash,role) VALUES($1,$2,'Solo race QA','disabled','customer')",[a.id,a.id+'@example.invalid']);await db.query("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval '1 hour')",[a.token,a.id])}
  await db.query("INSERT INTO demo_departures(id,slug,departure,capacity,active,is_public,demo,group_batch,group_price,group_cutoff) VALUES($1,$2,'2099-12-20',1,true,true,true,true,7001,'2099-12-18')",[batch,slug])
  await db.query('COMMIT');committed=true
  const run=async(a:typeof actors[number])=>{const c=await fixturePool.connect();try{await c.query('BEGIN');await c.query('SET LOCAL ROLE travel_app');const result=(await c.query("SELECT demo_group_action($1,$2,'hold',$3,1,$4) AS result",[a.id,a.token,batch,randomUUID()])).rows[0].result;await c.query('COMMIT');return result.status}finally{await c.query('ROLLBACK').catch(()=>{});c.release()}}
  assert.deepEqual((await Promise.all(actors.map(run))).sort(),[200,409])
  assert.equal((await db.query('SELECT held FROM public_group_departures WHERE id=$1',[batch])).rows[0].held,1)
 }finally{
  await db.query('ROLLBACK').catch(()=>{})
  if(committed){
   await db.query('BEGIN')
   // No shared catalogue or account changes: exact random fixture IDs only.
   await db.query('DELETE FROM audit_events WHERE actor_id=ANY($1::uuid[])',[actors.map(a=>a.id)])
   for(const a of actors)await db.query("DELETE FROM users WHERE id=$1 AND email=$2 AND display_name='Solo race QA'",[a.id,a.id+'@example.invalid'])
   await db.query('DELETE FROM demo_departures WHERE id=$1 AND slug=$2',[batch,slug])
   await db.query("DELETE FROM catalog_packages WHERE slug=$1 AND title='Synthetic local race QA only'",[slug])
   await db.query('COMMIT')
  }
  db.release();await fixturePool.end()
 }
})

