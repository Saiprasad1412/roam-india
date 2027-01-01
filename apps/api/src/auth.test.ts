import { accountSecurity, changeInput } from './modules/accountSecurity.js'
import type { PoolClient } from 'pg'
import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { app } from './app.js'
import { pool } from './db.js'
import { credentials, access, hashPassword, verifyPassword, limiter, validPassword } from './modules/security.js'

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

test('eight-character password minimum applies to registration, login and change',()=>{
  for (const size of [7,8,128,129]){
    const password='a'.repeat(size),expected=size>=8&&size<=128
    assert.equal(validPassword(password),expected)
    assert.equal(Boolean(credentials({...input,password,name:'Test'},true)),expected)
    assert.equal(Boolean(credentials({...input,password},false)),expected)
    assert.equal(Boolean(changeInput({currentPassword:input.password,newPassword:password})),expected)
  }
  assert.equal(validPassword('        '),false)
})

test('salted password verification',async () => {
  const hash = await hashPassword(input.password)
  assert.notEqual(hash,await hashPassword(input.password))
  assert.ok(await verifyPassword(input.password,hash))
  assert.equal(await verifyPassword('wrong password',hash),false)
})

test('password change rejects injected fields, reuse and Google-only accounts',async()=>{
  const change={currentPassword:randomUUID(),newPassword:randomUUID()}
  assert.deepEqual(changeInput(change),change)
  for (const patch of [{user_id:randomUUID()},{role:'admin'},{newPassword:'short'},
    {currentPassword:null},{newPassword:change.currentPassword},{newPassword:'a'.repeat(129)}])
    assert.equal(changeInput({...change,...patch}),undefined)
  const google={query:async()=>({rows:[]})} as unknown as PoolClient
  assert.equal((await accountSecurity(google,'customer',Buffer.alloc(32),false,change)).status,403)
  const encoded=await hashPassword(randomUUID())
  const local={query:async()=>({rows:[{password_hash:encoded}]})} as unknown as PoolClient
  const prepared=await accountSecurity(local,'customer',Buffer.alloc(32),false,change)
  assert.equal((await prepared.change!()).status,403)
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
  assert.equal((await request('security')).status,401)
  assert.equal((await request('security',{action:'revokeOthers'},'','https://example.invalid')).status,403)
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
      const first=login.headers.get('set-cookie')!.split(';')[0]
      async function signIn(password:string) {
        const r=await request('login',{email:input.email,password})
        assert.equal(r.status,204)
        return r.headers.get('set-cookie')!.split(';')[0]
      }
      const second=await signIn(input.password)
      const info=await (await request('security',undefined,first)).json()
      assert.deepEqual(Object.keys(info).sort(),['created_at','expires_at','has_password','others'])
      assert.equal(info.others,1)
      assert.equal((await request('security',{action:'revokeOthers'},first)).status,204)
      assert.equal((await request('me',undefined,second)).status,401)
      const third=await signIn(input.password)
      const thirdInfo=await (await request('security',undefined,third)).json()
      const change={currentPassword:input.password,newPassword:randomUUID()}
      assert.equal((await request('security',{...change,currentPassword:randomUUID()},first)).status,403)
      assert.equal((await request('me',undefined,third)).status,200)
      const replies=await Promise.all([first,third].map(c=>request('security',change,c)))
      assert.equal(replies.filter(r=>r.status===204).length,1)
      assert.ok(replies.every(r=>[204,401,409].includes(r.status)))
      const rotated=replies.find(r=>r.ok)!.headers.get('set-cookie')!.split(';')[0]
      for(const old of [first,third]) assert.equal((await request('me',undefined,old)).status,401)
      const fresh=await (await request('security',undefined,rotated)).json()
      assert.equal(fresh.others,0)
      assert.equal(fresh.expires_at,replies[0].ok?info.expires_at:thirdInfo.expires_at)
      assert.equal((await request('login',input)).status,401)
      await signIn(change.newPassword)
      assert.equal((await request('logout',{},rotated)).status,204)
    })
})


test('headers, bounds, CSRF, generic errors and isolated throttling',async t=>{
  const server=app.listen(0,'127.0.0.1')
  t.after(()=>{server.close()})
  await once(server,'listening')
  const address=server.address()
  assert.ok(address && typeof address!=='string')
  const base='http://127.0.0.1:'+address.port
  const origin=process.env.WEB_ORIGIN || 'http://localhost:3000'
  const post=(body:string,extra:Record<string,string>={},path='/auth/profile')=>fetch(base+path,{
    method:'POST',body,headers:{origin,'x-travel-request':'1','content-type':'application/json',...extra}})
  for (const [path,status] of [['/health',200],['/auth/me',401],['/private-marker',404],
    ['/packages?q='+'x'.repeat(4096),414],['/packages?q=%00',400],['/packages?'+'q=x&'.repeat(33),400]] as const) {
    const res=await fetch(base+path)
    assert.equal(res.status,status)
    assert.equal(res.headers.get('x-powered-by'),null)
    assert.equal(res.headers.get('x-content-type-options'),'nosniff')
    assert.equal(res.headers.get('referrer-policy'),'no-referrer')
    assert.equal(res.headers.get('cache-control'),'no-store')
    assert.match(res.headers.get('content-security-policy')??'',/frame-ancestors 'none'/)
    assert.ok(!(await res.text()).includes('private-marker'))
  }
  for (const extra of [{origin:'null'},{origin:origin+'.invalid'},{'x-travel-request':'0'},
    {'content-type':'text/plain'}] as Record<string,string>[]) assert.equal((await post('{}',extra)).status,403)
  for (const body of ['[]','true','{"private-marker":']) {
    const res=await post(body)
    assert.equal(res.status,400)
    assert.ok(!(await res.text()).includes('private-marker'))
  }
  assert.equal((await post(JSON.stringify({name:'x'.repeat(5000)}))).status,413)
  assert.equal((await post('{}',{},'/auth/test-payment?amount=1')).status,400)
  const cookie=origin.startsWith('https:')?'__Host-travel_sid':'travel_local_sid'
  assert.equal((await fetch(base+'/auth/me',{headers:{cookie:cookie+'=a; '+cookie+'=b'}})).status,400)
  assert.equal((await post('{}',{},'/auth/trips?id='+randomUUID())).status,401)
  const path='/webhooks/razorpay-test?invalid'
  for(let n=0;n<60;n++)
    assert.equal((await post('{}',{'x-forwarded-for':'192.0.2.'+n},path)).status,400)
  const throttled=await post('{}',{},path)
  assert.equal(throttled.status,429)
  assert.equal(throttled.headers.get('retry-after'),'60')
  assert.equal((await post('{}')).status,401)
})
