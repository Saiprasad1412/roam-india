import { inbox, inboxArgs } from './modules/inbox.js'
import type { Inbox } from '../../../contracts/inbox.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { randomBytes, randomUUID } from 'node:crypto'
import { app } from './app.js'
import { pool } from './db.js'
import { parseBooking } from './modules/bookings.js'
import type { DemoBooking, Preview } from '../../../contracts/bookings.js'
import type { Trip } from '../../../contracts/trips.js'

const plan = {destination:'Araku',slug:'coffee-walk',date:'2099-05-10',travelers:2,
  stay:'Flexible',meals:'Vegetarian',transport:'Private',notes:'Slow pace'}
const add = {action:'create',plan}


const create = {action:'create',key:randomUUID(),draft:randomUUID(),revision:'a'.repeat(64)}

test('sandbox accepts only explicit create or cancel intents',()=>{
  assert.deepEqual(parseBooking(create),create)
  const cancel = {action:'cancel',id:randomUUID()}
  assert.deepEqual(parseBooking(cancel),cancel)
  for (const patch of [{key:'bad'},{draft:''},{revision:'bad'},{price:1},{total:1},{user_id:randomUUID()},
    {status:'simulated'},{travelers:1},{action:'other'}]) assert.equal(parseBooking({...create,...patch}),undefined)
  assert.equal(parseBooking({...cancel,status:'cancelled'}),undefined)
  assert.equal(parseBooking({action:'cancel'}),undefined)
})

test('inbox queries and read commands reject ownership and control fields',()=>{
  const id=randomUUID()
  assert.deepEqual(inboxArgs(true,{after:id,limit:'25'},null),[id,25,null])
  for (const query of [{user:id},{after:'bad'},{limit:'26'},{limit:'0'},{limit:['1']}])
    assert.equal(inboxArgs(true,query,null),undefined)
  for (const body of [{action:'read',id,owner:id},{action:'read',id,read_at:'now'},{action:'send',id}])
    assert.equal(inboxArgs(false,{},body),undefined)
})

test('bookings HTTP boundary',async t => {
  const server = app.listen(0,'127.0.0.1')
  t.after(async () => { server.close(); await pool?.end() })
  await once(server,'listening')
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const port = address.port
  const origin = process.env.WEB_ORIGIN || 'http://localhost:3000'
  function request(cookie='',body?:object,path='bookings',site=origin,header='1') {
    return fetch('http://127.0.0.1:'+port+'/auth/'+path,{
      method:body ? 'POST':'GET',body:JSON.stringify(body),
      headers:{cookie,origin:site,'x-travel-request':header,'content-type':'application/json'},
    })
  }
  assert.equal((await request('',undefined,'notifications')).status,401)
  assert.equal((await request('',{action:'read',id:randomUUID()},'notifications','https://example.invalid')).status,403)
  assert.equal((await request()).status,401)
  assert.equal((await request('',create)).status,401)
  assert.equal((await request('',{action:'package-prepare'})).status,401)
  assert.equal((await request('',{action:'package-settle',padding:'a'.repeat(6000)})).status,401)
  assert.equal((await request('',{action:'package-settle',padding:'a'.repeat(13000)})).status,413)
  assert.equal((await request('',{padding:'a'.repeat(6000)},'profile')).status,413)
  assert.equal((await request('',{action:'package-settle'},'bookings','https://example.invalid')).status,403)
  assert.equal((await request('',create,'bookings','https://example.invalid')).status,403)
  assert.equal((await request('',create,'bookings',origin,'')).status,403)

  await t.test('PostgreSQL demo lifecycle, retries, ownership and snapshots',
    {skip:process.env.RUN_DB_TESTS!=='1'},async () => {
      assert.ok(pool)
      const customer = () => ({email:randomUUID()+'@example.invalid',password:randomUUID()})
      const first = customer()
      async function signIn(input:typeof first,register=true) {
        const res = await request('',register ? {...input,name:'Test'} : input,register ? 'register':'login')
        assert.equal(res.status,204)
        return res.headers.get('set-cookie')!.split(';')[0]
      }
      const a = await signIn(first)
      const b = await signIn(customer())
      async function read<T>(res:Response):Promise<T[]> {
        assert.equal(res.status,200)
        return res.json()
      }
      const [draft] = await read<Trip>(await request(a,add,'trips'))
      const review = 'bookings?draft='+draft.id
      const [initial] = await read<Preview>(await request(a,undefined,review))
      assert.equal(initial.total,initial.price*2)
      assert.equal((await request(b,undefined,review)).status,404)
      const intent = {...create,draft:draft.id,revision:initial.revision}
      assert.equal((await request(b,intent)).status,409)
      assert.equal((await request(a,{...intent,status:'simulated'})).status,400)
      assert.equal((await request(a,{...intent,total:1})).status,400)
      assert.equal((await request(a,{...intent,user_id:randomUUID()})).status,400)
      const path = 'trips?id='+draft.id
      await read(await request(a,{action:'update',plan:{...plan,travelers:3}},path))
      assert.equal((await request(a,intent)).status,409)
      const [updated] = await read<Preview>(await request(a,undefined,review))
      const submit = {...intent,revision:updated.revision}
      const [firstResult,secondResult] = await Promise.all([request(a,submit),request(a,submit)])
      const [record] = await read<DemoBooking>(firstResult)
      assert.deepEqual(await read(secondResult),[record])
      assert.equal(record.price,initial.price)
      assert.equal(record.total,initial.price*3)
      assert.equal(record.currency,'INR')
      assert.equal(record.status,'simulated')
      assert.equal((await request(a,intent)).status,409)
      assert.equal((await request(a,{...submit,draft:randomUUID()})).status,409)
      assert.deepEqual(await read(await request(a)),[record])
      assert.deepEqual(await read(await request(b)),[])
      const detail = 'bookings?id='+record.id
      const cancel = {action:'cancel',id:record.id}
      assert.equal((await request(b,undefined,detail)).status,404)
      assert.equal((await request(b,cancel)).status,404)
      await read(await request(a,{action:'update',plan:{...plan,slug:null}},path))
      assert.equal((await request(a,undefined,review)).status,404)
      await read(await request(a,{action:'delete'},path))
      assert.equal((await request(a,{...submit,key:randomUUID()})).status,409)
      assert.deepEqual(await read(await request(a,submit)),[record])
      assert.deepEqual(await read(await request(a,undefined,detail)),[record])
      const [cancelled] = await read<DemoBooking>(await request(a,cancel))
      assert.equal(cancelled.status,'simulated_cancelled')
      assert.ok(cancelled.cancelled_at)
      assert.deepEqual(await read(await request(a,cancel)),[cancelled])
      assert.deepEqual(await read(await request(a,submit)),[cancelled])
      async function notices(cookie:string,suffix=''):Promise<Inbox> {
        const result=await request(cookie,undefined,'notifications'+suffix)
        assert.equal(result.status,200)
        return result.json()
      }
      const firstPage=await notices(a,'?limit=1')
      assert.equal(firstPage.unread,2)
      assert.equal(firstPage.more,true)
      const [notice]=firstPage.items
      assert.equal(notice.kind,'booking_cancelled')
      assert.deepEqual(Object.keys(notice).sort(),['booking','group_reservation','id','imported','kind','read_at','recorded_at','waitlist_id'])
      assert.equal(notice.booking,record.id)
      assert.equal(notice.group_reservation,null)
      assert.equal(notice.waitlist_id,null)
      const next='?after='+notice.id
      const secondPage=await notices(a,next)
      assert.deepEqual(secondPage.items.map(n=>n.kind),['booking_created'])
      assert.equal(secondPage.more,false)
      assert.deepEqual(await notices(b),{items:[],unread:0,more:false})
      assert.equal((await request(b,undefined,'notifications'+next)).status,404)
      const mark={action:'read',id:notice.id}
      assert.equal((await request(b,mark,'notifications')).status,404)
      assert.equal((await request(a,mark,'notifications')).status,204)
      const afterRead=await notices(a)
      assert.equal(afterRead.unread,1)
      assert.ok(afterRead.items[0].read_at)
      assert.equal((await request(a,mark,'notifications')).status,204)
      assert.deepEqual(await notices(a),afterRead)
      for (const cookie of [a,b]) await request(cookie,{},'logout')
    })
})

import pg from 'pg'
import {parsePeople,parseSelection,parseContact,parseTransfer,packageCheckout} from './modules/packageCheckout.js'
import {bookings as bookingRecords} from './modules/bookings.js'
import {paymentHistory} from './modules/paymentHistory.js'
import {transferReview,vehiclePlan} from './modules/packageTransfer.js'
test('direct package checkout validates exact selection and private traveller inputs',()=>{
 const valid={package:'coffee-walk',tier:'Comfort',meal:'included',travelers:2,date:'2099-04-01'}
 assert.ok(parseSelection(valid))
 for(const invalid of [{tier:['Comfort']},{meal:'fake'},{tier:'Essential',meal:'self-arranged'},{travelers:13},{travelers:0},{date:'2099-02-31'},{price:1},{package:'../../x'}])assert.equal(parseSelection({...valid,...invalid}),undefined)
 assert.deepEqual(parsePeople([{name:' QA Adult ',age:30},{name:'QA Child',age:0}],2),[{name:'QA Adult',age:30},{name:'QA Child',age:0}])
 for(const invalid of [[{name:'QA',age:12}],[{name:'QA',age:121}],[{name:'',age:18}],[{name:'QA',age:18,id:'x'}],[{name:'QA',age:'18'}]])assert.equal(parsePeople(invalid,1),undefined)
 assert.equal(parsePeople([{name:'QA',age:30}],2),undefined)
})
test('package simulator payment and owner-isolated booking lifecycle (rollback only)',{skip:process.env.RUN_DB_TESTS!=='1'||!process.env.ROAM_TEST_PROVISIONER_PASSWORD},async()=>{
 const fixturePool=new pg.Pool({host:'127.0.0.1',port:55432,database:'travel_local',user:'travel_provisioner',password:process.env.ROAM_TEST_PROVISIONER_PASSWORD,max:1})
 const db=await fixturePool.connect(),user=randomUUID(),other=randomUUID()
 try{
  assert.deepEqual((await db.query('SELECT current_database() AS database,inet_server_port() AS port,inet_server_addr()::text AS host,current_user AS role')).rows,[{database:'travel_local',port:55432,host:'127.0.0.1/32',role:'travel_provisioner'}])
  await db.query('BEGIN')
  for(const id of [user,other])await db.query("INSERT INTO users(id,email,display_name,password_hash,role) VALUES($1,$2,'Local checkout rollback QA','non-authentic checkout rollback fixture','customer')",[id,id+'@example.invalid'])
  const session=randomBytes(32),otherSession=randomBytes(32)
  for(const [id,token] of [[user,session],[other,otherSession]])await db.query("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval '1 hour')",[token,id])
  await db.query('SET LOCAL ROLE travel_app')
  const active=(await db.query('SELECT slug,pickup,end_city FROM public_catalog WHERE demo ORDER BY slug')).rows
  for(const row of active){
   for(const tier of ['Essential','Comfort','Luxury']){
    const checked=await packageCheckout(db,user,true,{package:row.slug,tier,meal:'included',travelers:'2',date:'2099-04-01'},null)
    assert.equal(checked.status,200,row.slug+' '+tier)
    const verified=checked.items![0] as {total:number;packageSubtotal:number;transport:ReturnType<typeof transferReview>}
    assert.equal(verified.transport.pickup.hub,row.pickup);assert.equal(verified.transport.drop.hub,row.end_city||row.pickup)
    assert.equal(verified.transport.supplement,0);assert.equal(verified.total,verified.packageSubtotal)
    if(tier==='Essential')assert.equal(verified.transport.drop.options.length,1)
    else{
     assert.equal(verified.transport.drop.options[0].label,(row.end_city||row.pickup)+' city limits (included)')
     const outside=await packageCheckout(db,user,false,{},{action:'package-price',selection:{package:row.slug,tier,meal:'included',travelers:2,date:'2099-04-01'},transfer:{pickup:'base',drop:'other'}})
     const unknown=outside.items![0] as {total:number|null;transport:ReturnType<typeof transferReview>}
     assert.equal(unknown.total,null);assert.equal(unknown.transport.ready,false);assert.equal(unknown.transport.drop.hub,row.end_city||row.pickup)
    }
   }
  }
  const selection={package:'coffee-walk',tier:'Comfort',meal:'included',travelers:2,date:'2099-04-01'}
  const query={...selection,travelers:'2'}
  const people=[{name:'Demo Adult',age:32},{name:'Demo Child',age:8}]
  const read=await packageCheckout(db,user,true,query,null)
  assert.equal(read.status,200)
  const offer=read.items![0] as {total:number;price:number;revision:string}
  const actual=(await db.query("SELECT (tiers->'Comfort'->>'price')::int+package_meal_allowance('Comfort',days) AS price FROM public_catalog WHERE slug='coffee-walk'")).rows[0]
  assert.equal(offer.total,actual.price*2)
  const transfer={pickup:'guntur',drop:'mahabubnagar'}
  const contact={mobile:'9876543210',pickupPoint:'Demo Guntur hotel',dropPoint:'Demo Mahabubnagar hotel',diet:'vegetarian',access:'',emergencyName:'',emergencyMobile:''}
  const priced=await packageCheckout(db,user,false,{},{action:'package-price',selection,transfer})
  assert.equal(priced.status,200)
  const reviewed=priced.items![0] as {total:number;packageSubtotal:number;revision:string;transport:{supplement:number;ready:boolean}}
  assert.equal(reviewed.packageSubtotal,offer.total);assert.equal(reviewed.transport.supplement,21900);assert.equal(reviewed.total,offer.total+21900)
  const unsupported=await packageCheckout(db,user,false,{},{action:'package-price',selection,transfer:{pickup:'other',drop:'base'}})
  assert.equal((unsupported.items![0] as {total:number|null}).total,null)
  assert.equal((await packageCheckout(db,user,false,{},{action:'package-prepare',key:randomUUID(),selection,transfer:{pickup:'other',drop:'base'},revision:(unsupported.items![0] as {revision:string}).revision})).status,409)
  const prepare=async(key=randomUUID())=>{
   const input={action:'package-prepare',key,selection,transfer,revision:reviewed.revision}
   const result=await packageCheckout(db,user,false,{},input)
   assert.equal(result.status,200)
   const item=result.items![0] as {id:string;state:string;booking:string|null;amount:number}
   assert.equal(item.state,'pending')
   assert.equal(item.amount,reviewed.total)
   assert.deepEqual((await packageCheckout(db,user,false,{},input)).items,result.items)
   return item
  }
  const failed=await prepare()
  assert.equal((await packageCheckout(db,other,false,{},{action:'package-settle',id:failed.id,scenario:'failure'})).status,404)
  const failedResult=await packageCheckout(db,user,false,{},{action:'package-settle',id:failed.id,scenario:'failure'})
  assert.equal((failedResult.items![0] as {state:string}).state,'failed')
  assert.deepEqual((await packageCheckout(db,user,false,{},{action:'package-settle',id:failed.id,scenario:'failure'})).items,failedResult.items)
  const cancelled=await prepare()
  assert.equal(((await packageCheckout(db,user,false,{},{action:'package-settle',id:cancelled.id,scenario:'cancel'})).items![0] as {state:string}).state,'cancelled')
  assert.equal((await bookingRecords(db,user,true,{},null)).items!.length,0)
  const pending=await prepare()
  const settle={action:'package-settle',id:pending.id,scenario:'success',people,contact}
  assert.equal((await packageCheckout(db,user,false,{},{...settle,amount:1})).status,400)
  assert.equal((await packageCheckout(db,user,false,{},{...settle,people:[{name:'Wrong',age:130}]})).status,400)
  assert.equal((await bookingRecords(db,user,false,{},{action:'create',draft:pending.id,key:randomUUID(),revision:offer.revision})).status,409)
  const success=await packageCheckout(db,user,false,{},settle)
  assert.equal(success.status,200)
  const confirmation=success.items![0] as {id:string;state:string;booking:string;amount:number}
  assert.equal(confirmation.state,'confirmed')
  assert.equal(confirmation.amount,reviewed.total)
  assert.ok(confirmation.booking)
  assert.deepEqual((await packageCheckout(db,user,false,{},settle)).items,success.items)
  assert.equal((await packageCheckout(db,user,false,{},{...settle,people:[...people.slice(0,1),{name:'Other',age:10}]})).status,409)
  assert.equal((await packageCheckout(db,other,false,{},settle)).status,404)
  const records=await bookingRecords(db,user,true,{id:confirmation.booking},null)
  const saved=records.items![0] as DemoBooking
  assert.equal(saved.total,reviewed.total);assert.equal(saved.package_subtotal,offer.total);assert.equal(saved.transport_supplement,21900);assert.equal(saved.booking_contact?.mobile,"+919876543210");assert.equal(saved.booking_contact?.email,user+"@example.invalid");assert.equal(saved.checkout_transport?.pickup.label,"Guntur")
  assert.equal(saved.simulation_payment_id,pending.id)
  assert.deepEqual(saved.traveller_details,people)
  assert.equal((await bookingRecords(db,other,true,{id:confirmation.booking},null)).status,404)
  const listing=await bookingRecords(db,user,true,{},null)
  assert.equal(listing.items!.length,1)
  assert.equal((listing.items![0] as DemoBooking).traveller_details,null);assert.equal((listing.items![0] as DemoBooking).booking_contact,null)
  const history=await paymentHistory(db,user,Buffer.alloc(32),{booking:confirmation.booking,kind:'simulator'})
  assert.equal(history.status,200)
  assert.deepEqual(history.items?.records.map(r=>({booking:r.booking,paise:r.paise,state:r.state})),[{booking:confirmation.booking,paise:String(reviewed.total*100),state:'simulated'}])
  assert.deepEqual((await paymentHistory(db,other,Buffer.alloc(32),{booking:confirmation.booking,kind:'simulator'})).items?.records,[])
  const ownerNotices=await inbox(db,user,session,true,{},null)
  assert.equal(ownerNotices.status,200);assert.ok('inbox' in ownerNotices)
  const [notice]=ownerNotices.inbox.items
  assert.deepEqual(Object.keys(notice).sort(),['booking','group_reservation','id','imported','kind','read_at','recorded_at','waitlist_id'])
  assert.equal(notice.kind,'booking_created');assert.equal(notice.booking,confirmation.booking);assert.equal(notice.group_reservation,null);assert.equal(notice.waitlist_id,null)
  assert.deepEqual(await inbox(db,other,otherSession,true,{},null),{status:200,inbox:{items:[],unread:0,more:false}})
  assert.equal((await inbox(db,other,otherSession,true,{after:notice.id},null)).status,404)
  assert.equal((await inbox(db,other,otherSession,false,{},{action:'read',id:notice.id})).status,404)
  assert.equal((await inbox(db,user,session,false,{},{action:'read',id:notice.id})).status,204)
 }finally{await db.query('ROLLBACK');db.release();await fixturePool.end()}
})






test('curated transfer plans differ by real published corridor and capacity, with base transport included',()=>{
 const guntur=transferReview('Comfort',2,'Visakhapatnam','Visakhapatnam','guntur','base')
 const mahabub=transferReview('Comfort',2,'Visakhapatnam','Visakhapatnam','mahabubnagar','base')
 assert.equal(guntur.supplement,8100);assert.equal(mahabub.supplement,13800)
 assert.equal(transferReview('Comfort',5,'Visakhapatnam','Visakhapatnam','guntur','base').supplement,9800)
 assert.equal(transferReview('Comfort',3,'Visakhapatnam','Visakhapatnam','guntur','base').supplement,8100)
 assert.equal(transferReview('Luxury',10,'Visakhapatnam','Visakhapatnam','base','base').supplement,0)
 assert.equal(vehiclePlan('Luxury',11).count,3)
 assert.equal(vehiclePlan('Comfort',10).capacity,10);assert.equal(vehiclePlan('Comfort',12).label,'Minibus (17-seat class)')
 assert.equal(transferReview('Comfort',2,'Visakhapatnam','Visakhapatnam','other','base').ready,false)
 assert.equal(parseTransfer({pickup:'guntur',drop:'base'},'Essential'),undefined)
 assert.equal(parseContact({mobile:'bad',pickupPoint:'Demo',dropPoint:'Demo',diet:'',access:'',emergencyName:'',emergencyMobile:''},'Comfort',{pickup:'base',drop:'base'}),undefined)
})


