import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { app } from './app.js'
import { pool } from './db.js'
import { parseHold } from './modules/holds.js'
import type { Departure,Hold } from '../../../contracts/holds.js'

const create = {action:'create',id:randomUUID(),seats:2,key:randomUUID()}
test('bounded immutable hold inputs',()=>{
  assert.deepEqual(parseHold(create),create)
  for (const patch of [{key:'bad'},{seats:0},{seats:13},{seats:1.5},{seats:'2'},{user_id:randomUUID()},
    {expires:'2099'},{price:10},{status:'active'},{action:'release'},{id:'bad'}])
    assert.equal(parseHold({...create,...patch}),undefined)
})

test('holds HTTP boundary',async t => {
  const server = app.listen(0,'127.0.0.1')
  t.after(async () => { server.close(); await pool?.end() })
  await once(server,'listening')
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const port = address.port
  const origin = process.env.WEB_ORIGIN || 'http://localhost:3000'
  function request(cookie='',body?:object,path='holds',site=origin,header='1') {
    return fetch('http://127.0.0.1:'+port+'/auth/'+path,{
      method:body ? 'POST':'GET',body:JSON.stringify(body),
      headers:{cookie,origin:site,'x-travel-request':header,'content-type':'application/json'},
    })
  }
  assert.equal((await request()).status,401)
  assert.equal((await request('',create)).status,401)
  assert.equal((await request('',create,'holds','https://example.invalid')).status,403)
  assert.equal((await request('',create,'holds',origin,'')).status,403)

  const dates = 'http://127.0.0.1:'+port+'/departures/'
  assert.equal((await fetch(dates+'bad%20slug')).status,404)
  assert.equal((await fetch(dates+'lake-cruise?owner=1')).status,400)
  if (!pool) assert.equal((await fetch(dates+'lake-cruise')).status,503)
  await t.test('two customers compete for the final seats',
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
      const available = async()=>read<Departure>(await fetch(dates+'lake-cruise'))
      const trip = (await available()).find(d=>d.remaining===12)
      assert.ok(trip?.demo)
      const intent = {...create,id:trip.id,seats:12}
      assert.equal((await request(a,{...intent,expires:'later'})).status,400)
      const responses = await Promise.all([request(a,intent),request(b,intent)])
      assert.deepEqual(responses.map(r=>r.status).sort(),[200,409])
      const [owner,other] = responses[0].ok?[a,b]:[b,a]
      const [hold] = await read<Hold>(responses.find(r=>r.ok)!)
      const release = {action:'release',id:hold.id}
      try {
        assert.equal((await available()).find(d=>d.id===trip.id)?.remaining,0)
        assert.deepEqual(await read(await request(owner,intent)),[hold])
        assert.equal((await request(owner,{...intent,seats:1})).status,409)
        assert.deepEqual(await read(await request(other)),[])
        assert.equal((await request(other,release)).status,404)
      } finally {
        await read(await request(owner,release))
      }
      assert.equal((await read<Hold>(await request(owner,release)))[0].status,'released')
      assert.equal((await available()).find(d=>d.id===trip.id)?.remaining,12)
    })
})
