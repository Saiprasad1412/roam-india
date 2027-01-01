import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID,randomBytes} from 'node:crypto'
import pg from 'pg'
import {inbox} from './modules/inbox.js'

test('group notices reflect actual reservation state, do not duplicate and cannot cross owners (local rollback)',{skip:process.env.RUN_DB_TESTS!=='1'||!process.env.ROAM_TEST_PROVISIONER_PASSWORD},async()=>{
 const fixturePool=new pg.Pool({host:'127.0.0.1',port:55432,database:'travel_local',user:'travel_provisioner',password:process.env.ROAM_TEST_PROVISIONER_PASSWORD,max:1})
 const db=await fixturePool.connect()
 try{
  assert.deepEqual((await db.query('SELECT current_database() AS database,inet_server_port() AS port,inet_server_addr()::text AS host,current_user AS role')).rows,[{database:'travel_local',port:55432,host:'127.0.0.1/32',role:'travel_provisioner'}])
  await db.query('BEGIN')
  async function actor(){const id=randomUUID(),token=randomBytes(32)
   await db.query("INSERT INTO users(id,email,display_name,password_hash,role) VALUES($1,$2,'Local rollback QA','disabled','customer')",[id,id+'@example.invalid'])
   await db.query("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval '1 hour')",[token,id])
   return {id,token}
  }
  const first=await actor(),other=await actor()
  const batches=Array.from({length:3},()=>randomUUID())
  for(let i=0;i<batches.length;i++)await db.query("INSERT INTO demo_departures(id,slug,departure,capacity,active,is_public,demo,group_batch,group_price,group_cutoff) VALUES($1,'coffee-walk',$2::date,2,true,true,true,true,5999,$2::date-2)",[batches[i],'2099-01-'+String(i+15)])
  await db.query('SET LOCAL ROLE travel_app')
  assert.deepEqual((await db.query("SELECT current_user AS role,(SELECT rolsuper FROM pg_roles WHERE rolname=current_user) AS superuser")).rows,[{role:'travel_app',superuser:false}])
  async function action(a:typeof first,op:string,id:string|null=null,seats:number|null=null,key:string|null=null){return (await db.query('SELECT demo_group_action($1,$2,$3,$4,$5,$6) AS result',[a.id,a.token,op,id,seats,key])).rows[0].result}
  async function read(a:typeof first,query:Record<string,unknown>={limit:'25'}){return (await inbox(db,a.id,a.token,true,query,null)) as {status:number,inbox:{unread:number,items:{id:string,kind:string,group_reservation:string,read_at:string|null}[]}}}
  async function hold(a:typeof first,batch:string){const held=await action(a,'hold',batch,1,randomUUID());assert.equal(held.status,200);return held.items[0].id as string}
  const a=await hold(first,batches[0])
  assert.deepEqual((await read(first)).inbox.items.map(n=>n.kind),['group_held'])
  assert.equal((await read(other)).inbox.items.length,0)
  assert.equal((await action(first,'pay_success',a)).status,200)
  assert.deepEqual(new Set((await read(first)).inbox.items.map(n=>n.kind)),new Set(['group_held','group_reserved']))
  const b=await hold(other,batches[0])
  assert.equal((await action(other,'pay_success',b)).status,200)
  const confirmed=(await read(first)).inbox
  assert.deepEqual(new Set(confirmed.items.map(n=>n.kind)),new Set(['group_held','group_reserved','group_confirmed']))
  assert(confirmed.items.every(n=>n.group_reservation===a))
  assert.equal((await read(first)).inbox.items.length,3)
  const n=confirmed.items.find(n=>n.kind==='group_confirmed')!
  assert.equal((await inbox(db,other.id,other.token,false,{},{action:'read',id:n.id})).status,404)
  assert.equal((await inbox(db,first.id,first.token,false,{},{action:'read',id:n.id})).status,204)
  assert.equal((await read(first)).inbox.unread,2)
  assert.equal((await read(other,{after:n.id,limit:'25'})).status,404)
  const c=await hold(first,batches[1]);assert.equal((await action(first,'cancel',c)).status,200)
  const d=await hold(first,batches[1]);assert.equal((await action(first,'pay_success',d)).status,200)
  const e=await hold(first,batches[2])
  await db.query('RESET ROLE')
  await db.query("UPDATE demo_departures SET departure='1999-01-15',group_cutoff='1999-01-13' WHERE id=$1",[batches[0]])
  await db.query("UPDATE demo_departures SET group_cancelled_at=clock_timestamp() WHERE id=$1",[batches[1]])
  await db.query("UPDATE demo_group_reservations SET held_until=clock_timestamp()-interval '1 minute' WHERE id=$1",[e])
  await db.query('SET LOCAL ROLE travel_app')
  const latest=await read(first)
  for(const [id,kind] of [[a,'group_completed'],[c,'group_cancelled'],[d,'group_batch_cancelled'],[e,'group_expired']])assert(latest.inbox.items.some(n=>n.group_reservation===id&&n.kind===kind),kind)
  assert.equal(new Set(latest.inbox.items.map(n=>n.id)).size,latest.inbox.items.length)
  assert.equal((await read(first)).inbox.items.length,latest.inbox.items.length)
  assert.equal((await inbox(db,first.id,randomBytes(32),true,{},null)).status,403)
 }finally{await db.query('ROLLBACK');db.release();await fixturePool.end()}
})
