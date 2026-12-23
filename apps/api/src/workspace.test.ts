import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import test from 'node:test'
import pg from 'pg'
import { access, digest, hashPassword } from './modules/security.js'
import { canReview, partnerReviewCapability, capabilities, isWorkspaceRole, workspaceAccess } from './modules/workspace.js'

test('all six scopes are exclusive, including administration',()=>{
  const roles = ['admin','partner','finance','marketing','ops','support']
  assert.deepEqual(Object.keys(capabilities).sort(),roles.slice().sort())
  for (const role of roles) {
    assert.equal(canReview(role,partnerReviewCapability),role==='admin')
    assert.equal(canReview(role,'unknown'),false)
    assert.equal(access(role),403)
    for (const scope of roles) assert.equal(workspaceAccess(role,scope),role===scope)
  }
  for (const value of [null,undefined,'','customer','unknown','toString','__proto__',['ops']]) {
    assert.equal(isWorkspaceRole(value),false)
    assert.equal(workspaceAccess(value,value),false)
    assert.equal(workspaceAccess('admin',value),false)
  }
})

test('HTTP workspace boundary with isolated synthetic identity rows',async t=>{
  // This test file runs in a separate Node test process. No connection or persisted identity.
  const original = process.env.DATABASE_URL
  const password = randomUUID()
  const input = {email:randomUUID()+'@example.invalid',password}
  const row = {id:randomUUID(),name:'Fixture',email:input.email,role:'partner',
    disabled_at:null as Date|null,password_hash:await hashPassword(password)}
  let session:Buffer|undefined
  const path = 'workspace/partner-applications'
  const profile = {id:randomUUID(),revision:2,organization:'Demo tours',region:'Kerala',
    services:['Guide'],profile:'Fictional walking tours',decision:null as string|null}
  const action = {id:profile.id,revision:2,decision:'simulated_accepted'}
  let expired = false
  const client = {
    release(){},
    async query(sql:string,values:unknown[]=[]){
      if (sql.startsWith("SELECT set_config('travel.review_actor'")) {
        assert.deepEqual(values,[row.id,session?.toString('hex')])
        return {rows:[]}
      }
      if (sql.includes('FROM submitted_profiles')) {
        return {rows:values[0] && values[0]!==profile.id ? [] : [{...profile,user_id:row.id,email:row.email,actor_id:row.id}]}
      }
      if (sql.includes('record_demo_review')) {
        const recorded = values[0]===profile.id && values[1]===profile.revision && !profile.decision
        if (recorded) profile.decision=String(values[2])
        return {rows:[{recorded}]}
      }
      if (sql.startsWith('SELECT id,password_hash')) return {rows:[row]}
      if (sql.startsWith('INSERT INTO sessions')) session=values[0] as Buffer
      else if (sql.startsWith('UPDATE sessions')) session=undefined
      else if (sql.startsWith('SELECT u.id')) {
        assert.match(sql,/s.revoked_at IS NULL AND s.expires_at>now\(\)/)
        assert.match(sql,/u.disabled_at IS NULL FOR UPDATE OF s,u/)
        return {rows:session?.equals(values[0] as Buffer) && !expired && !row.disabled_at ? [row] : []}
      } else if (!['BEGIN','COMMIT','ROLLBACK'].includes(sql) && !sql.startsWith('INSERT INTO audit_events')) {
        throw new Error('Unexpected customer query')
      }
      return {rows:[]}
    },
  }
  t.mock.method(pg.Pool.prototype,'connect',async()=>client)
  process.env.DATABASE_URL='postgresql://fixture:'+randomUUID()+'@127.0.0.1:1/travel_local'
  t.after(()=>{ if (original===undefined) delete process.env.DATABASE_URL
    else process.env.DATABASE_URL=original })
  const {app} = await import('./app.js')
  const server = app.listen(0,'127.0.0.1')
  t.after(()=>{server.close()})
  await once(server,'listening')
  const address = server.address()
  assert.ok(address && typeof address!=='string')
  const base = 'http://127.0.0.1:'+address.port+'/auth/'
  const origin = process.env.WEB_ORIGIN || 'http://localhost:3000'
  function request(path:string,body?:object,cookie='',site=origin) {
    return fetch(base+path,{method:body?'POST':'GET',body:JSON.stringify(body),
      headers:{cookie,origin:site,'content-type':'application/json','x-travel-request':'1'}})
  }
  const login = 'workspace/login'
  assert.equal((await request(path)).status,401)
  assert.equal((await request(path,action)).status,401)
  assert.equal((await request('workspace')).status,401)
  assert.equal((await request(login,input,'','https://example.invalid')).status,403)
  assert.equal((await request(login,{...input,role:'admin'})).status,400)
  assert.equal((await request('register',{...input,name:'Test',role:'ops'})).status,400)
  assert.equal((await request('login',input)).status,403)
  assert.equal((await request(login,{...input,password:randomUUID()})).status,401)
  const signed = await request(login,input)
  assert.equal(signed.status,204)
  const cookie = signed.headers.get('set-cookie')!.split(';')[0]
  assert.ok(session?.equals(digest(cookie.split('=')[1])))
  const get = (path:string)=>request(path,undefined,cookie)
  assert.deepEqual(await (await get('workspace?scope=partner')).json(),{
    name:row.name,email:row.email,role:'partner',capability:'workspace.partner.self.read',
  })
  for (const path of ['workspace?scope=admin','workspace?scope=partner&scope=ops','workspace?scope=bogus',
    'me','wishlist','trips','bookings','support']) assert.equal((await get(path)).status,403)
  assert.equal((await request('profile',{name:'Other'},cookie)).status,403)
  assert.equal((await get(path)).status,403)
  assert.equal((await request(path,action,cookie)).status,403)
  row.role='admin'
  assert.equal((await get('partner-application')).status,403)
  assert.equal((await get('workspace?scope=partner')).status,403)
  assert.deepEqual(await (await get(path)).json(),[profile])
  assert.deepEqual(await (await get(path+'?id='+profile.id)).json(),[profile])
  assert.equal((await get(path+'?id='+randomUUID())).status,404)
  assert.equal((await request(path,action,cookie,'https://example.invalid')).status,403)
  for (const patch of [{actor_id:row.id},{role:'admin'},{decision:'approved'},{revision:0}]) {
    assert.equal((await request(path,{...action,...patch},cookie)).status,400)
  }
  assert.equal((await request(path,{...action,revision:1},cookie)).status,409)
  assert.equal((await request(path,action,cookie)).status,200)
  assert.equal((await request(path,action,cookie)).status,409)
  assert.equal((await request(path,{...action,decision:'simulated_declined'},cookie)).status,409)
  assert.equal((await get(path)).status,200)
  expired=true
  assert.equal((await get('workspace')).status,401)
  expired=false
  row.disabled_at=new Date()
  assert.equal((await get('workspace')).status,401)
  assert.equal((await request(login,input)).status,401)
  row.disabled_at=null
  row.role='ops'
  assert.equal((await get('workspace?scope=partner')).status,403)
  assert.equal((await request('logout',{},cookie)).status,204)
  assert.equal((await get('workspace')).status,401)
  row.role='customer'
  assert.equal((await request(login,input)).status,403)
  const customer = await request('login',input)
  assert.equal(customer.status,204)
  assert.equal((await request(path,undefined,customer.headers.get('set-cookie')!.split(';')[0])).status,403)
  assert.equal((await request('workspace',undefined,customer.headers.get('set-cookie')!.split(';')[0])).status,403)
})
