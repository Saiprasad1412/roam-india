import { inboxArgs } from './modules/inbox.js'
import type { Inbox } from '../../../contracts/inbox.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { app } from './app.js'
import { pool } from './db.js'
import { parseBooking } from './modules/bookings.js'
import type { DemoBooking, Preview } from '../../../contracts/bookings.js'
import type { Trip } from '../../../contracts/trips.js'

const plan = {destination:'Kerala',slug:'lake-cruise',date:'2099-05-10',travelers:2,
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
      assert.deepEqual(Object.keys(notice).sort(),['booking','id','imported','kind','read_at','recorded_at'])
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
