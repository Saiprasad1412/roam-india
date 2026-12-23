import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { app } from './app.js'
import { pool } from './db.js'
import { credentials, access, hashPassword, verifyPassword, limiter } from './modules/security.js'

const input = {email: randomUUID() + '@example.invalid', password: randomUUID()}
test('input, privilege boundaries and throttle', () => {
  assert.equal(access(),401)
  assert.equal(access('admin'),403)
  assert.equal(access('customer'),200)
  assert.equal(credentials({...input, name:'Test', role:'admin'},true),undefined)
  assert.equal(credentials({...input, password:'short'},false),undefined)
  assert.equal(credentials({...input, email:'invalid'},false),undefined)
  assert.equal(credentials({...input, name:'  '},true),undefined)
  assert.equal(credentials(input,false)?.email,input.email)
  const allow = limiter()
  for (let i=0;i<12;i++) assert.ok(allow())
  assert.equal(allow(),false)
})

test('salted password verification',async () => {
  const hash = await hashPassword(input.password)
  assert.notEqual(hash,await hashPassword(input.password))
  assert.ok(await verifyPassword(input.password,hash))
  assert.equal(await verifyPassword('wrong password',hash),false)
})

test('local HTTP boundaries',async t => {
  const server = app.listen(0,'127.0.0.1')
  t.after(async () => { server.close(); await pool?.end() })
  await once(server,'listening')
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Expected TCP listener')
  const port = address.port
  const origin = process.env.WEB_ORIGIN || 'http://localhost:3000'
  function request(path:string, body?:object, cookie='', site=origin) {
    return fetch('http://127.0.0.1:' + port + '/auth/' + path,{
      method:body ? 'POST':'GET',body:JSON.stringify(body),
      headers:{origin:site, cookie, 'content-type':'application/json','x-travel-request':'1'},
    })
  }
  assert.equal((await request('me')).status,401)
  assert.equal((await request('profile',{name:'Test'})).status,401)
  assert.equal((await request('login',input,'','https://example.invalid')).status,403)
  assert.equal((await request('register',{...input,name:'Test', role:'admin'})).status,400)
  await t.test('PostgreSQL registration, profile, revocation and login',
    {skip:process.env.RUN_DB_TESTS !== '1'},async () => {
      const response = await request('register',{...input,name:'Test'})
      assert.equal(response.status,204)
      const header = response.headers.get('set-cookie') || ''
      assert.match(header,/HttpOnly/i)
      assert.match(header,/SameSite=Lax/i)
      const cookie = header.split(';')[0]
      assert.equal((await request('workspace/login',input)).status,403)
      assert.equal((await request('workspace',undefined,cookie)).status,403)
      assert.equal((await request('workspace?scope=admin',undefined,cookie)).status,403)
      assert.equal((await (await request('me',undefined,cookie)).json() as {role:string}).role,'customer')
      assert.equal((await request('profile',{name:'Updated'},cookie)).status,204)
      assert.equal((await (await request('me',undefined,cookie)).json() as {name:string}).name,'Updated')
      assert.equal((await request('logout',{},cookie)).status,204)
      assert.equal((await request('me',undefined,cookie)).status,401)
      assert.equal((await request('login',{...input,password:'wrong password'})).status,401)
      const login = await request('login',input)
      assert.equal(login.status,204)
      assert.equal((await request('logout',{},login.headers.get('set-cookie')!.split(';')[0])).status,204)
    })
})
