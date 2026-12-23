import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { app } from './app.js'
import { pool } from './db.js'
import { access } from './modules/security.js'
import { change } from './modules/wishlist.js'
import type { SavedPackage } from '../../../contracts/catalog.js'

const add = {slug:'lake-cruise',saved:true}
const remove = {...add,saved:false}

test('wishlist accepts only slug and boolean intent for customers', () => {
  assert.deepEqual(change(add),add)
  assert.deepEqual(change(remove),remove)
  for (const invalid of [null,{},[],{...add,userId:randomUUID()},{...add,saved:'false'},
    {...add,slug:'x'.repeat(81)},{...add,slug:"x' OR true --"}]) assert.equal(change(invalid),undefined)
  assert.equal(access('partner'),403)
  assert.equal(access('admin'),403)
})

test('wishlist HTTP boundary',async t => {
  const server = app.listen(0,'127.0.0.1')
  t.after(async () => { server.close(); await pool?.end() })
  await once(server,'listening')
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const port = address.port
  const origin = process.env.WEB_ORIGIN || 'http://localhost:3000'
  function request(cookie='',body?:object,path='wishlist',site=origin,header='1') {
    return fetch('http://127.0.0.1:'+port+'/auth/'+path,{
      method:body ? 'POST':'GET',body:JSON.stringify(body),
      headers:{cookie,origin:site,'x-travel-request':header,'content-type':'application/json'},
    })
  }
  assert.equal((await request()).status,401)
  assert.equal((await request('',add)).status,401)
  assert.equal((await request('',remove,'wishlist','https://example.invalid')).status,403)
  assert.equal((await request('',add,'wishlist',origin,'')).status,403)

  await t.test('restricted PostgreSQL role, isolation, persistence and idempotence',
    {skip:process.env.RUN_DB_TESTS!=='1'},async () => {
      assert.ok(pool)
      const customer = () => ({email:randomUUID()+'@example.invalid',password:randomUUID()})
      const first = customer()
      async function signIn(input:typeof first,register=true) {
        const res = await request('',register ? {...input,name:'Test'} : input,register ? 'register':'login')
        assert.equal(res.status,204)
        return res.headers.get('set-cookie')!.split(';')[0]
      }
      async function list(cookie:string,body?:object):Promise<SavedPackage[]> {
        const res = await request(cookie,body)
        assert.equal(res.status,200)
        assert.equal(res.headers.get('cache-control'),'no-store')
        return res.json()
      }
      const a = await signIn(first)
      const b = await signIn(customer())
      assert.equal((await request(a,{...add,user_id:'other'})).status,400)
      assert.equal((await request(a,{...add,slug:'does-not-exist'})).status,404)
      const saved = await list(a,add)
      assert.equal(saved.length,1)
      assert.equal(saved[0].slug,add.slug)
      assert.ok(Date.parse(saved[0].saved_at))
      assert.deepEqual(await list(a,add),saved)
      assert.deepEqual(await list(b),[])
      assert.deepEqual(await list(b,remove),[])
      assert.deepEqual(await list(a),saved)
      assert.equal((await list(b,add)).length,1)
      assert.equal((await request(a,{},'logout')).status,204)
      assert.equal((await request(a)).status,401)
      const again = await signIn(first,false)
      assert.deepEqual(await list(again),saved)
      assert.deepEqual(await list(again,remove),[])
      assert.deepEqual(await list(again,remove),[])
      assert.equal((await list(b)).length,1)
      assert.deepEqual(await list(b,remove),[])
      for (const cookie of [b,again]) await request(cookie,{},'logout')
    })
})
