import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { app } from './app.js'
import { pool } from './db.js'
import { parseSupport } from './modules/support.js'
import { access } from './modules/security.js'
import type { Ticket } from '../../../contracts/support.js'
import type { DemoBooking, Preview } from '../../../contracts/bookings.js'
import type { Trip } from '../../../contracts/trips.js'

const plan = {destination:'Kerala',slug:'lake-cruise',date:'2099-05-10',travelers:2,
  stay:'Flexible',meals:'Vegetarian',transport:'Private',notes:'Slow pace'}
const add = {action:'create',plan}



const create = {action:'create',subject:'Planning question',message:'Which pickup city?',category:'Trip planning'}

test('support validates customer-only actions and bounded plain text',()=>{
  assert.deepEqual(parseSupport(create),{...create,booking:undefined})
  assert.equal(access('support'),403)
  assert.equal(access('admin'),403)
  assert.equal(access('customer'),200)
  for (const patch of [{subject:' '},{subject:'x'.repeat(101)},{message:'x'.repeat(801)},
    {message:'\u0000'},{message:'1234 5678 9012 3456'},{subject:'two\nlines'},
    {category:'invalid'},{booking:'bad'},{status:'closed'},{user_id:randomUUID()},
    {staff:true},{role:'admin'},{attachment:'file'}]) assert.equal(parseSupport({...create,...patch}),undefined)
  assert.equal(parseSupport({action:'follow',id:randomUUID(),message:'Hi',author:'staff'}),undefined)
  assert.equal(parseSupport({action:'close',id:'wrong'}),undefined)
})

test('support HTTP boundary',async t => {
  const server = app.listen(0,'127.0.0.1')
  t.after(async () => { server.close(); await pool?.end() })
  await once(server,'listening')
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const port = address.port
  const origin = process.env.WEB_ORIGIN || 'http://localhost:3000'
  function request(cookie='',body?:object,path='support',site=origin,header='1') {
    return fetch('http://127.0.0.1:'+port+'/auth/'+path,{
      method:body ? 'POST':'GET',body:JSON.stringify(body),
      headers:{cookie,origin:site,'x-travel-request':header,'content-type':'application/json'},
    })
  }
  assert.equal((await request()).status,401)
  assert.equal((await request('',create)).status,401)
  assert.equal((await request('',create,'support','https://example.invalid')).status,403)
  assert.equal((await request('',create,'support',origin,'')).status,403)

  await t.test('PostgreSQL ticket isolation and customer thread',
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
      const [preview] = await read<Preview>(await request(a,undefined,'bookings?draft='+draft.id))
      const [record] = await read<DemoBooking>(await request(a,{action:'create',draft:draft.id,
        revision:preview.revision,key:randomUUID()},'bookings'))
      const linked = {...create,booking:record.id}
      assert.equal((await request(a,{...create,booking:randomUUID()})).status,404)
      assert.equal((await request(b,linked)).status,404)
      assert.equal((await request(a,{...linked,status:'closed'})).status,400)
      const [ticket] = await read<Ticket>(await request(a,linked))
      assert.equal(ticket.booking_id,record.id)
      assert.equal(ticket.status,'open')
      const id = ticket.id
      const path = 'support?id='+id
      const follow = {action:'follow',id,message:'Another question'}
      const close = {action:'close',id}
      const reopen = {action:'reopen',id}
      assert.deepEqual(await read(await request(b)),[])
      assert.equal((await request(b,undefined,path)).status,404)
      for (const action of [follow,close,reopen]) assert.equal((await request(b,action)).status,404)
      await read(await request(a,follow))
      const closed = await read<Ticket>(await request(a,close))
      assert.equal(closed[0].status,'closed')
      assert.deepEqual(await read(await request(a,close)),closed)
      assert.equal((await request(a,follow)).status,409)
      await read(await request(a,reopen))
      await read(await request(a,{...follow,message:'Last question'}))
      await request(a,{},'logout')
      const again = await signIn(first,false)
      const [saved] = await read<Ticket>(await request(again,undefined,path))
      assert.equal(saved.status,'open')
      assert.deepEqual(saved.messages?.map(m=>m.message),[create.message,follow.message,'Last question'])
      assert.equal((await read<Ticket>(await request(again)))[0].id,id)
      for (const cookie of [again,b]) await request(cookie,{},'logout')
    })
})
