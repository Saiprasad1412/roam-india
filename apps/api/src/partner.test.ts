import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { app } from './app.js'
import { pool } from './db.js'
import { parseApplication, transition } from './modules/partner.js'
import type { PartnerApplication } from '../../../contracts/partner.js'

const fields = {organization:'Demo Valley Tours',region:'Kerala',services:['Hotel','Guide'],profile:'Fictional local walking tours.'}
const create = {action:'create',fields}

test('application accepts only fictional profile fields and bounded categories',()=>{
  assert.deepEqual(parseApplication(create),create)
  for (const patch of [{organization:' '},{region:'x'.repeat(61)},{organization:'a'.repeat(81)},
    {profile:'short'},{profile:'x'.repeat(401)},{profile:'Account 1234567890'},
    {profile:'example@example.invalid'},{region:'test\nregion'},{services:[]},{services:['Hotel','Hotel']},
    {services:['Invalid']},{file:'sample'},{role:'partner'},{status:'submitted'}]) {
    assert.equal(parseApplication({action:'create',fields:{...fields,...patch}}),undefined)
  }
  for (const invalid of [{...create,user_id:randomUUID()},{...create,role:'admin'},{...create,status:'submitted'},
    {action:'approve',id:randomUUID(),revision:1},{action:'edit',fields,id:'bad',revision:1}]) {
    assert.equal(parseApplication(invalid),undefined)
  }
})

test('only draft submission, withdrawal and reopening are available',()=>{
  const states = ['draft','submitted','withdrawn'] as const
  assert.deepEqual(states.map(state=>transition(state,'submit')),['submitted','submitted',undefined])
  assert.deepEqual(states.map(state=>transition(state,'withdraw')),[undefined,'withdrawn','withdrawn'])
  assert.deepEqual(states.map(state=>transition(state,'reopen')),[undefined,undefined,'draft'])
})

test('partner-application HTTP boundary',async t => {
  const server = app.listen(0,'127.0.0.1')
  t.after(async () => { server.close(); await pool?.end() })
  await once(server,'listening')
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const port = address.port
  const origin = process.env.WEB_ORIGIN || 'http://localhost:3000'
  function request(cookie='',body?:object,path='partner-application',site=origin,header='1') {
    return fetch('http://127.0.0.1:'+port+'/auth/'+path,{
      method:body ? 'POST':'GET',body:JSON.stringify(body),
      headers:{cookie,origin:site,'x-travel-request':header,'content-type':'application/json'},
    })
  }
  assert.equal((await request()).status,401)
  assert.equal((await request('',create)).status,401)
  assert.equal((await request('',create,'partner-application','https://example.invalid')).status,403)
  assert.equal((await request('',create,'partner-application',origin,'')).status,403)

  await t.test('PostgreSQL application isolation and transitions',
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
      async function read(res:Response):Promise<PartnerApplication[]> {
        assert.equal(res.status,200)
        return res.json()
      }
      const [draft] = await read(await request(a,create))
      assert.equal(draft.status,'draft')
      assert.equal((await request(a,create)).status,409)
      const id = draft.id
      const edit = {action:'edit',fields:{...fields,region:'Telangana'},id,revision:draft.revision}
      assert.deepEqual(await read(await request(b)),[])
      assert.equal((await request(b,edit)).status,404)
      assert.equal((await request(a,{...edit,role:'partner'})).status,400)
      const [edited] = await read(await request(a,edit))
      assert.equal(edited.region,'Telangana')
      assert.equal((await request(a,edit)).status,409)
      const submit = {action:'submit',id,revision:edited.revision}
      assert.equal((await request(a,{...submit,action:'withdraw'})).status,409)
      const [submitted] = await read(await request(a,submit))
      assert.equal(submitted.status,'submitted')
      assert.equal(submitted.decision,null)
      assert.equal((await request(a,undefined,'workspace/partner-applications')).status,403)
      assert.equal((await request(a,{id,revision:submitted.revision,decision:'simulated_accepted'},'workspace/partner-applications')).status,403)
      assert.deepEqual(await read(await request(a,submit)),[submitted])
      assert.equal((await request(a,{...edit,revision:submitted.revision})).status,409)
      const withdraw = {action:'withdraw',id,revision:submitted.revision}
      const [other] = await read(await request(b,create))
      assert.notEqual(other.id,id)
      assert.equal((await request(b,withdraw)).status,404)
      assert.equal((await request(a,undefined,'workspace')).status,403)
      assert.equal((await request(a,{},'logout')).status,204)
      const again = await signIn(first,false)
      assert.deepEqual(await read(await request(again)),[submitted])
      const [withdrawn] = await read(await request(again,withdraw))
      assert.equal(withdrawn.status,'withdrawn')
      assert.deepEqual(await read(await request(again,withdraw)),[withdrawn])
      const [reopened] = await read(await request(again,{action:'reopen',id,revision:withdrawn.revision}))
      assert.equal(reopened.status,'draft')
      assert.equal((await request(again,submit)).status,409)
      assert.deepEqual(await read(await request(b)),[other])
      for (const cookie of [again,b]) await request(cookie,{},'logout')
    })
})
