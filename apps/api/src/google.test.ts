import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { flow, google, googleReturnPath, hostedWeb, lifetime, redirect, resolveCustomer, web } from './modules/google.js'
import { digest } from './modules/security.js'
import { app } from './app.js'

test('disabled configuration and callback',async t => {
  assert.equal(google('client','',web),undefined)
  assert.equal(google('client','secret','http://localhost:3100'),undefined)
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) return t.skip('configured')
  const server = app.listen(0,'127.0.0.1')
  t.after(() => {server.close()})
  await once(server,'listening')
  const addr = server.address()
  assert.ok(addr && typeof addr !== 'string')
  const base = 'http://127.0.0.1:' + addr.port + '/auth/google/'
  assert.deepEqual(await (await fetch(base+'status')).json(),{enabled:false})
  assert.equal((await fetch(base+'callback?code=invalid',{redirect:'manual'})).status,503)
  assert.equal((await fetch(base+'start',{method:'POST',body:'{}',headers:{
    origin:process.env.WEB_ORIGIN || 'http://localhost:3000','content-type':'application/json','x-travel-request':'1',
  }})).status,503)
})

function fixture(overrides:Record<string,unknown> = {},returnTo?:string,redirectUri?:string) {
  let time = 1000000
  let calls = 0
  let nonce = ''
  let challenge = ''
  const auth = flow({clientId:'client',redirectUri,async exchange(code,verifier) {
    calls++
    assert.equal(code,'sample')
    assert.equal(digest(verifier).toString('base64url'),challenge)
    return {iss:'https://accounts.google.com',aud:'client',exp:2000,nonce,
      email_verified:true,email:'Tester@Example.invalid',sub:'123',name:'Test',...overrides}
  }},()=>time)
  const {url,binding} = auth.start(returnTo)!
  const params = new URL(url).searchParams
  nonce = params.get('nonce')!
  challenge = params.get('code_challenge')!
  const query = {code:'sample',state:params.get('state')!}
  return {auth,query,params,binding,calls:()=>calls,expire:()=>{ time += lifetime }}
}

test('PKCE, exact callback, scopes, browser binding and single-use state',async () => {
  const {auth,query,params,binding,calls} = fixture()
  assert.equal(params.get('scope'),'openid email profile')
  assert.equal(params.get('redirect_uri'),redirect)
  assert.equal(params.get('code_challenge_method'),'S256')
  assert.equal(await auth.finish(query,'other'),undefined)
  assert.equal(await auth.finish({...query,state:'other'},binding),undefined)
  assert.equal(calls(),0)
  const [first,replay] = await Promise.all([auth.finish(query,binding),auth.finish(query,binding)])
  assert.equal(first?.email,'tester@example.invalid')
  assert.equal(first?.subject,'123')
  assert.equal(replay,undefined)
  assert.equal(calls(),1)
})

test('expired, cancelled and malformed callbacks cannot exchange',async () => {
  for (const change of [{error:'denied'},{code:''},{code:['a','b']},{expire:true}]) {
    const f = fixture()
    if ('expire' in change) f.expire()
    assert.equal(await f.auth.finish({...f.query,...change},f.binding),undefined)
    assert.equal(await f.auth.finish(f.query,f.binding),undefined)
    assert.equal(f.calls(),0)
  }
})

test('reject incorrect signed claims after mocked verification',async () => {
  for (const bad of [{nonce:'wrong'},{iss:'wrong'},{aud:'wrong'},{azp:'wrong'},
    {email_verified:false},{email_verified:'true'},{exp:1000},{sub:''},{email:'invalid'}]) {
    const f = fixture(bad)
    assert.equal(await f.auth.finish(f.query,f.binding),undefined)
    assert.equal(f.calls(),1)
  }
})

test('subject-only customer lookup, no collision linking or privileged access',async () => {
  const identity = {subject:'123',email:'existing@example.invalid',name:'Example'}
  const create = async () => undefined // SQL ON CONFLICT DO NOTHING
  assert.equal(await resolveCustomer(identity,{bySubject:async()=>undefined,create}),undefined)
  assert.equal(await resolveCustomer(identity,{bySubject:async()=>undefined,create:async()=> 'new'}),'new')
  for (const role of ['admin','customer']) {
    const result = await resolveCustomer(identity,{bySubject:async subject => {
      assert.equal(subject,'123')
      return {id:'existing',role,disabled_at:null}
    },create})
    assert.equal(result,role === 'customer' ? 'existing' : null)
  }
})

test('hosted Google is fail-closed unless exact verified HTTPS origin, separate web-client configuration and explicit opt-in are present',()=>{
 const id='synthetic-test.apps.googleusercontent.com',secret='synthetic-test-only'
 const enabled={hosted:true,enabled:true}
 assert.equal(google(id,secret,hostedWeb,{hosted:true}),undefined)
 assert.equal(google(id,secret,hostedWeb,{hosted:true,enabled:false}),undefined)
 assert.equal(google(id,'',hostedWeb,enabled),undefined)
 assert.equal(google('not-a-web-client',secret,hostedWeb,enabled),undefined)
 for(const origin of ['https://another-app.onrender.com','http://roam-india.onrender.com','https://roam-india.onrender.com.evil.invalid','https://roam-india.onrender.com/','http://127.0.0.1:3100'])assert.equal(google(id,secret,origin,enabled),undefined)
 assert.equal(google(id,secret,hostedWeb,enabled)?.redirectUri,hostedWeb+'/api/auth/google/callback')
 assert.equal(google('old-local','synthetic-test',web)?.redirectUri,redirect)
})
test('return route is bound to the one-time state, not callback parameters, with exact hosted callback',async()=>{
 const path='/packages?days=long-weekend&activity=hike'
 const f=fixture({},path,hostedWeb+'/api/auth/google/callback')
 assert.equal(f.params.get('redirect_uri'),hostedWeb+'/api/auth/google/callback')
 assert.equal(f.params.has('returnTo'),false)
 const result=await f.auth.finish({...f.query,returnTo:'https://evil.invalid'},f.binding)
 assert.equal(result?.returnTo,path)
 assert.equal(await f.auth.finish(f.query,f.binding),undefined)
 assert.equal(googleReturnPath('/account/privacy'),'/account/privacy')
 assert.equal(googleReturnPath('/packages/coffee-walk?tier=Comfort#departures'),'/packages/coffee-walk?tier=Comfort#departures')
 for(const bad of ['https://evil.invalid','//evil.invalid','/\\evil.invalid','/auth/google/callback','/workspace/admin','/packages?next=https://evil.invalid','/packages?days=3&days=4','/packages?q=%0A','/packages#evil','/login?returnTo=//evil.invalid'])assert.equal(googleReturnPath(bad),'/account')
})