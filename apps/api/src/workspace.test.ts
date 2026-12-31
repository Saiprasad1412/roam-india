import { reviewArgs } from './modules/privateReviews.js'
import { parseIntent as parseCampaign } from './modules/campaigns.js'
import { canManageCampaigns, campaignCapability } from './modules/workspace.js'
import { canHandleCases, caseCapability } from './modules/workspace.js'
import { parseCase } from './modules/cases.js'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import test from 'node:test'
import pg from 'pg'
import { access, digest, hashPassword } from './modules/security.js'
import { parseIntent } from './modules/proposals.js'
import { parseCheck } from './modules/fulfilment.js'
import { canManageFulfilment, fulfilmentCapability } from './modules/workspace.js'
import { reportPeriod, reconcile } from './modules/finance.js'
import { canReadDemoReport, financeReportCapability, canPropose, proposalCapability, canReview, partnerReviewCapability, capabilities, isWorkspaceRole, workspaceAccess } from './modules/workspace.js'

const check = {reference:'a'.repeat(24),item:'transport',checked:true}
test('ops accepts only a simulation reference, known task and explicit boolean',()=>{
  assert.deepEqual(parseCheck(check),check)
  for (const item of ['itinerary','transport','accommodation']) assert.ok(parseCheck({...check,item,checked:false}))
  for (const patch of [{item:'cancelled_at'},{item:'__proto__'},{item:['transport']},{reference:randomUUID()},
    {checked:'true'},{checked:1},{actor_id:randomUUID()},{role:'ops'},{price:1},{note:'private'}]) {
    assert.equal(parseCheck({...check,...patch}),undefined)
  }
})

const totals = {records:'3',active:'2',cancelled:'1',active_inr:'45100',cancelled_inr:'8500',combined_inr:'53600'}
const empty = {records:'0',active:'0',cancelled:'0',active_inr:'0',cancelled_inr:'0',combined_inr:'0'}

test('finance period uses inclusive IST dates and rejects invalid ranges',()=>{
  const now = Date.parse('2026-12-24T18:30:00Z')
  assert.deepEqual(reportPeriod({},now),{from:'2026-11-26',to:'2026-12-25',today:'2026-12-25'})
  assert.equal(reportPeriod({},now-1)?.today,'2026-12-24')
  const year = {from:'2024-01-01',to:'2024-12-31'}
  assert.ok(reportPeriod(year,now))
  for (const bad of [{from:year.from},{...year,to:'2025-01-01'},{...year,from:'2024-02-30'},
    {...year,to:'2023-12-31'},{...year,role:'finance'},{...year,from:[year.from]},
    {from:'2026-12-25',to:'2026-12-26'},{from:'1999-12-31',to:'1999-12-31'}]) {
    assert.equal(reportPeriod(bad,now),undefined)
  }
})

test('report reconciles exact decimal strings and rejects inconsistent aggregates',()=>{
  assert.deepEqual(reconcile(empty),empty)
  assert.deepEqual(reconcile(totals),totals)
  assert.equal(reconcile({...totals,records:'4'}),undefined)
  assert.equal(reconcile({...totals,combined_inr:'53601'}),undefined)
  assert.equal(reconcile({...totals,active_inr:'-1'}),undefined)
  assert.ok(reconcile({...totals,active_inr:'9007199254740993',combined_inr:'9007199254749493'}))
})

const fields = {title:'Imaginary hills',destination:'Araku',region:'Andhra Pradesh',days:3,price_inr:9000,
  pickup:'Vizag',inclusions:'Trail walk',exclusions:'Taxes',stay:'Lodge',meals:'Breakfast',transport:'Jeep',guide:'Local guide'}
const create = {action:'create',demo:true,fields}

test('demo proposals reject private details, bounds and control fields',()=>{
  assert.ok(parseIntent(create))
  for (const patch of [{title:'a'},{guide:'mail@example.invalid'},{pickup:'1234567890'},{days:31},{days:0},
    {price_inr:0},{price_inr:9.1},{price_inr:1000001},{inclusions:'a'.repeat(251)},{guide:'Passport'},{bank:'test'}]) {
    assert.equal(parseIntent({...create,fields:{...fields,...patch}}),undefined)
  }
  for (const patch of [{demo:false},{owner_id:randomUUID()},{status:'published'},{action:'publish'},{role:'partner'}])
    assert.equal(parseIntent({...create,...patch}),undefined)
})

test('demo cases reject private text, stale format and injected control fields',()=>{
  const valid = {reference:check.reference,claim:randomUUID(),action:'reply',message:'Demo pickup is in Kochi.'}
  assert.deepEqual(parseCase(valid),valid)
  for (const message of ['','mail@example.invalid','Call 123','bank','x'.repeat(601),'a\nb','https://example.invalid'])
    assert.equal(parseCase({...valid,message}),undefined)
  for (const patch of [{actor_id:randomUUID()},{status:'closed'},{claim:'x'},{action:'close'},{reference:'invalid'}])
    assert.equal(parseCase({...valid,...patch}),undefined)
})

const plan = {title:'Demo hills',category:'Nature',objective:'Discovery',channel:'Email',copy_text:'Explore the valley.',planned:null}
const createPlan = {action:'create',demo:true,fields:plan}
test('campaign drafts reject delivery, private fields and invalid dates',()=>{
  assert.ok(parseCampaign(createPlan))
  for (const patch of [{channel:'SMS'},{title:'a@b.invalid'},{planned:'2027-02-29'},{copy_text:'Discount'},
    {category:'Audience'},{objective:'Sales'},{copy_text:'x'.repeat(401)},{budget:1},{recipients:[]}])
    assert.equal(parseCampaign({...createPlan,fields:{...plan,...patch}}),undefined)
  for (const patch of [{action:'send'},{action:'publish'},{demo:false},{owner_id:randomUUID()},{status:'ready'}])
    assert.equal(parseCampaign({...createPlan,...patch}),undefined)
})

test('all six scopes are exclusive, including administration',()=>{
  const roles = ['admin','partner','finance','marketing','ops','support']
  assert.deepEqual(Object.keys(capabilities).sort(),roles.slice().sort())
  for (const role of roles) {
    assert.equal(canHandleCases(role,caseCapability),role==='support')
    assert.equal(canManageFulfilment(role,fulfilmentCapability),role==='ops')
    assert.equal(canReadDemoReport(role,financeReportCapability),role==='finance')
    assert.equal(canManageCampaigns(role,campaignCapability),role==='marketing')
    assert.equal(canPropose(role,proposalCapability),role==='partner')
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
  const packages = 'workspace/partner/packages'
  const campaignId = randomUUID()
  const campaignEvents:string[] = []
  let campaign: {id:string,status:string,revision:number,title:string}|undefined
  const proposalId = randomUUID()
  const owner = row.id
  const events:string[] = []
  let proposal: {id:string,status:string,revision:number,title:string}|undefined
  const ops = 'workspace/ops/demo-fulfilment'
  const task = {reference:check.reference,title:'Local demo',trip_date:'2099-03-01',travelers:2,pickup:'Kochi',
    itinerary:false,transport:false,accommodation:false}
  let cancelled = false
  const report = 'workspace/finance/demo-report'
  const moderationPath='workspace/support/reviews'
  const casesPath = 'workspace/support/demo-cases'
  const summary = {reference:check.reference,category:'Other',created_at:'today',mine:false}
  const claim = randomUUID()
  let holder = ''
  let closed = false
  let expired = false
  const client = {
    release(){},
    async query(sql:string,values:unknown[]=[]){
      if (sql.includes('SELECT private_review(')) {
        assert.deepEqual(values,[row.id,session,row.role==='support','list',null,null,null,null,1])
        return {rows:[{result:{status:200,items:[]}}]}
      }
      if (sql.includes('travel.case_actor')) {
        assert.deepEqual(values,[row.id,session?.toString('hex')])
        return {rows:[]}
      }
      if (sql.includes('demo_case_queue()')) return {rows:closed || holder && holder!==row.id ? [] :
        [{...summary,mine:!!holder,email:row.email,subject:'Hidden',user_id:owner}]}
      if (sql.includes('demo_case_thread(')) return {rows:!closed && holder===row.id ?
        [{claim,subject:'Demo',email:row.email,messages:[{message:'Hello',simulated:false,created_at:'today',user_id:owner}]}]:[]}
      if (sql.includes('change_demo_case(')) {
        assert.equal(values[0],summary.reference)
        if (!closed && !holder && values[1]==='claim') holder=row.id
        const applied = !closed && holder===row.id && (values[1]==='claim' || values[2]===claim)
        if (applied && values[1]==='release') holder=''
        return {rows:[{applied}]}
      }
      if (sql.startsWith("SELECT set_config('travel.ops_actor'")) {
        assert.deepEqual(values,[row.id,session?.toString('hex')])
        return {rows:[]}
      }
      if (sql.includes('FROM demo_ops_queue()')) {
        return {rows:cancelled?[]:[{...task,user_id:row.id,email:row.email,name:row.name,price:5000}]}
      }
      if (sql.includes('set_demo_ops_check(')) {
        assert.deepEqual(values.slice(0,2),[check.reference,check.item])
        if (!cancelled) task.transport=Boolean(values[2])
        return {rows:[{applied:!cancelled}]}
      }
      if (sql.startsWith("SELECT set_config('travel.finance_actor'")) {
        assert.deepEqual(values,[row.id,session?.toString('hex')])
        return {rows:[]}
      }
      if (sql.includes('FROM finance_demo_report')) {
        assert.deepEqual(values,['2024-02-29','2024-02-29'])
        return {rows:[{...totals,user_id:row.id,email:row.email}]}
      }
      if (sql.startsWith("SELECT set_config('travel.campaign_actor'")) {
        assert.deepEqual(values,[row.id,session?.toString('hex')])
        return {rows:[]}
      }
      if (sql.startsWith('INSERT INTO demo_campaigns')) {
        assert.equal(values[0],owner)
        campaign = {id:campaignId,status:'draft',revision:1,title:String(values[1])}
        return {rows:[campaign]}
      }
      if (sql.includes('FROM demo_campaigns')) {
        assert.match(sql,/WHERE owner_id=\$1/)
        assert.equal(values[0],row.id)
        return {rows:campaign && values[0]===owner && (!values[1] || values[1]===campaignId)?[campaign]:[]}
      }
      if (sql.startsWith('UPDATE demo_campaigns') && campaign) {
        if (sql.includes('SET status=')) {
          assert.deepEqual(values.slice(1),[owner,campaignId,campaign.revision,campaign.status])
          campaign.status=String(values[0])
        } else {
          assert.equal(values[0],owner)
          assert.deepEqual(values.slice(-2),[campaignId,campaign.revision])
          campaign.title=String(values[1])
        }
        campaign.revision++
        return {rowCount:1,rows:[]}
      }
      if (sql.startsWith('INSERT INTO audit_events') && String(values[1]).startsWith('campaign_')) {
        assert.equal(values[0],owner)
        campaignEvents.push(String(values[1]))
      }
      if (sql.startsWith("SELECT set_config('travel.proposal_actor'")) {
        assert.deepEqual(values,[row.id,session?.toString('hex')])
        return {rows:[]}
      }
      if (sql.startsWith('INSERT INTO partner_proposals')) {
        assert.equal(values[0],owner)
        proposal = {id:proposalId,status:'draft',revision:1,title:String(values[1])}
        return {rows:[proposal]}
      }
      if (sql.includes('FROM partner_proposals')) {
        assert.match(sql,/WHERE owner_id=\$1/)
        assert.equal(values[0],row.id)
        return {rows:proposal && values[0]===owner && (!values[1] || values[1]===proposalId)?[proposal]:[]}
      }
      if (sql.startsWith('UPDATE partner_proposals') && proposal) {
        if (sql.includes('SET status=')) {
          assert.deepEqual(values.slice(1),[owner,proposalId,proposal.revision,proposal.status])
          proposal.status=String(values[0])
        } else {
          assert.equal(values[0],owner)
          assert.deepEqual(values.slice(-2),[proposalId,proposal.revision])
          proposal.title=String(values[1])
        }
        proposal.revision++
        return {rowCount:1,rows:[]}
      }
      if (sql.startsWith('INSERT INTO audit_events') && String(values[1]).startsWith('proposal_')) {
        assert.equal(values[0],owner)
        events.push(String(values[1]))
      }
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
        assert.match(sql,/s.revoked_at IS NULL AND s.expires_at>clock_timestamp\(\)/)
        assert.match(sql,/u.disabled_at IS NULL FOR UPDATE OF u,s/)
        return {rows:session?.equals(values[0] as Buffer) && !row.disabled_at ? [{...row,expires_at:new Date(expired?0:Date.now()+60000)}] : []}
      } else if (!['BEGIN','COMMIT','ROLLBACK'].includes(sql) && !sql.startsWith('INSERT INTO audit_events')) {
        throw new Error('Unexpected customer query')
      }
      return {rows:[]}
    },
  }
  t.mock.method(pg.Pool.prototype,'connect',async()=>client)
  process.env.DATABASE_URL='postgresql:'+'//fixture:'+randomUUID()+'@127.0.0.1:1/travel_local'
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
  assert.equal((await get('security')).status,403)
  assert.equal((await request('security',{action:'revokeOthers'},cookie)).status,403)
  assert.deepEqual(await (await get('workspace?scope=partner')).json(),{
    name:row.name,email:row.email,role:'partner',capability:'workspace.partner.self.read',
  })
  for (const path of ['workspace?scope=admin','workspace?scope=partner&scope=ops','workspace?scope=bogus',
    'me','wishlist','trips','bookings','support']) assert.equal((await get(path)).status,403)
  assert.equal((await request('profile',{name:'Other'},cookie)).status,403)
  assert.equal((await get(path)).status,403)
  assert.equal((await request(path,action,cookie)).status,403)
  assert.equal((await request(packages)).status,401)
  assert.equal((await request(packages,create,cookie,'https://example.invalid')).status,403)
  const post = (body:object)=>request(packages,body,cookie)
  const target = packages+'?id='+proposalId
  assert.equal((await post(create)).status,200)
  assert.equal((await get(target)).status,200)
  const edit = {action:'edit',demo:true,fields:{...fields,title:'Demo hills'},id:proposalId,revision:1}
  const submit = {action:'submit',id:proposalId,revision:2}
  row.id=randomUUID()
  assert.deepEqual(await (await get(packages)).json(),[])
  assert.equal((await get(target)).status,404)
  assert.equal((await post(edit)).status,404)
  assert.equal((await post(submit)).status,404)
  row.id=owner
  assert.equal((await post(edit)).status,200)
  assert.equal((await post(edit)).status,409)
  assert.equal((await post(submit)).status,200)
  assert.equal((await post(submit)).status,200)
  assert.equal((await post({...edit,revision:3})).status,409)
  assert.equal((await post({...submit,action:'withdraw',revision:3})).status,200)
  assert.equal((await post({...submit,action:'reopen',revision:4})).status,200)
  assert.equal((await post(submit)).status,409)
  assert.deepEqual(events,['proposal_create','proposal_edit','proposal_submit','proposal_withdraw','proposal_reopen'])
  assert.equal((await request(ops)).status,401)
  assert.equal((await get(ops)).status,403)
  assert.equal((await request(report)).status,401)
  assert.equal((await get(report)).status,403)
  assert.equal((await request(casesPath)).status,401)
  const plans = 'workspace/marketing/demo-campaigns'
  const savePlan = (body:object)=>request(plans,body,cookie)
  assert.equal((await request(plans)).status,401)
  assert.equal((await get(plans)).status,403)
  row.role='marketing'
  assert.equal((await request(plans,createPlan,cookie,'https://example.invalid')).status,403)
  assert.equal((await savePlan(createPlan)).status,200)
  const editPlan = {...createPlan,action:'edit',id:campaignId,revision:1}
  row.id=randomUUID()
  assert.deepEqual(await (await get(plans)).json(),[])
  assert.equal((await savePlan(editPlan)).status,404)
  row.id=owner
  assert.equal((await savePlan(editPlan)).status,200)
  assert.equal((await savePlan(editPlan)).status,409)
  for (const [index,action] of ['ready','archive','reopen'].entries()) {
    const change = {action,id:campaignId,revision:index+2}
    assert.equal((await savePlan(change)).status,200)
    assert.equal((await savePlan(change)).status,200)
  }
  assert.deepEqual(campaignEvents,['campaign_create','campaign_edit','campaign_ready','campaign_archive','campaign_reopen'])
  row.role='admin'
  assert.equal((await get(moderationPath)).status,403)
  assert.equal((await request('reviews')).status,401)
  assert.equal((await get(plans)).status,403)
  assert.equal((await get(casesPath)).status,403)
  assert.equal((await get(ops)).status,403)
  assert.equal((await request(ops,check,cookie)).status,403)
  assert.equal((await get(report)).status,403)
  assert.equal((await get(packages)).status,403)
  assert.equal((await post(create)).status,403)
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
  const opsLogin = await request(login,input)
  assert.equal(opsLogin.status,204)
  const opsCookie = opsLogin.headers.get('set-cookie')!.split(';')[0]
  const queue = (body?:object)=>request(ops,body,opsCookie)
  assert.deepEqual(await (await queue()).json(),[task])
  assert.equal((await request('bookings',undefined,opsCookie)).status,403)
  assert.equal((await request(ops,check,opsCookie,'https://example.invalid')).status,403)
  assert.equal((await request(ops+'?user=other',undefined,opsCookie)).status,400)
  assert.equal((await queue({...check,item:'payment'})).status,400)
  for (const checked of [true,true,false]) {
    assert.deepEqual(await (await queue({...check,checked})).json(),[{...task,transport:checked}])
  }
  cancelled=true
  assert.equal((await queue(check)).status,409)
  assert.deepEqual(await (await queue()).json(),[])
  assert.equal((await request('logout',{},opsCookie)).status,204)
  assert.equal((await queue()).status,401)
  row.role='customer'
  assert.equal((await request(login,input)).status,403)
  const customer = await request('login',input)
  assert.equal(customer.status,204)
  assert.equal((await request(packages,undefined,customer.headers.get('set-cookie')!.split(';')[0])).status,403)
  assert.equal((await request(path,undefined,customer.headers.get('set-cookie')!.split(';')[0])).status,403)
  assert.equal((await request(ops,undefined,customer.headers.get('set-cookie')!.split(';')[0])).status,403)
  assert.equal((await request(report,undefined,customer.headers.get('set-cookie')!.split(';')[0])).status,403)
  assert.equal((await request('workspace',undefined,customer.headers.get('set-cookie')!.split(';')[0])).status,403)

  assert.equal((await request(casesPath,undefined,customer.headers.get('set-cookie')!.split(';')[0])).status,403)
  assert.equal((await request(plans,undefined,customer.headers.get('set-cookie')!.split(';')[0])).status,403)
  const customerCookie = customer.headers.get('set-cookie')!.split(';')[0]
  assert.equal((await request('workspace/finance/test-reviews',undefined,customerCookie)).status,403)
  assert.equal((await request('workspace/finance/test-reviews',{action:'cancel',reference:randomUUID()},customerCookie)).status,403)
  assert.equal((await request('reviews',undefined,customerCookie)).status,200)
  assert.equal((await request(moderationPath,undefined,customerCookie)).status,403)
  assert.equal((await request('reviews',{action:'reviewed',reference:randomUUID(),revision:1},customerCookie)).status,400)
  row.role='support'
  const agent = (await request(login,input)).headers.get('set-cookie')!.split(';')[0]
  assert.equal((await request(moderationPath,undefined,agent)).status,200)
  assert.equal((await request('reviews',undefined,agent)).status,403)
  assert.equal((await request(moderationPath,{},agent,'https://example.invalid')).status,403)
  const handle = (body?:object)=>request(casesPath,body,agent)
  const thread = ()=>request(casesPath+'?reference='+summary.reference,undefined,agent)
  const take = {action:'claim',reference:summary.reference}
  const reply = {...take,action:'reply',claim,message:'Demo answer'}
  assert.deepEqual(await (await handle()).json(),[summary])
  assert.equal((await thread()).status,404)
  assert.equal((await request(casesPath,take,agent,'https://example.invalid')).status,403)
  assert.equal((await handle({...take,actor:owner})).status,400)
  assert.equal((await handle(take)).status,200)
  assert.equal((await handle(take)).status,200)
  assert.deepEqual(await (await thread()).json(),[{claim,subject:'Demo',messages:[{message:'Hello',simulated:false,created_at:'today'}]}])
  assert.equal((await handle({...reply,claim:randomUUID()})).status,409)
  assert.equal((await handle(reply)).status,200)
  const first = row.id
  row.id=randomUUID()
  assert.deepEqual(await (await handle()).json(),[])
  assert.equal((await thread()).status,404)
  assert.equal((await handle(take)).status,409)
  assert.equal((await handle(reply)).status,409)
  row.id=first
  assert.equal((await handle({...take,action:'release',claim})).status,200)
  closed=true
  assert.equal((await handle(take)).status,409)
  assert.equal((await handle(reply)).status,409)
  row.role='finance'
  const finance = await request(login,input)
  assert.equal(finance.status,204)
  const sid = finance.headers.get('set-cookie')!.split(';')[0]
  assert.equal((await request('test-review',{booking:randomUUID(),action:'request'},sid)).status,403)
  assert.equal((await request('test-payment',{action:'start',booking:randomUUID()},sid)).status,403)
  assert.equal((await request('notifications',undefined,sid)).status,403)
  assert.equal((await request('notifications',{action:'read',id:randomUUID()},sid)).status,403)
  assert.equal((await request('payments',undefined,sid)).status,403)
  const readReport = (suffix:string)=>request(report+suffix,undefined,sid)
  assert.equal((await request('bookings',undefined,sid)).status,403)
  assert.equal((await request(report,{},sid)).status,405)
  assert.equal((await readReport('?from=bad')).status,400)
  const result = await readReport('?from=2024-02-29&to=2024-02-29')
  assert.equal(result.status,200)
  assert.equal(result.headers.get('cache-control'),'no-store')
  const data = await result.json()
  assert.deepEqual(data,{...totals,from:'2024-02-29',to:'2024-02-29',today:data.today})
  expired=true
  assert.equal((await readReport('')).status,401)
})

test('private reviews accept bounded fictional drafts and explicit decisions only',()=>{
  const save={reference:randomUUID(),revision:0,action:'save',rating:4,text:'A fictional itinerary.'}
  assert.ok(reviewArgs(false,false,{},save))
  for(const patch of [{text:'too short'},{text:'x'.repeat(501)},{text:'mail@example.invalid'},
    {text:'Contact 12345'},{rating:6},{rating:2.5},{owner:randomUUID()},{verified:true},
    {status:'submitted'},{action:'publish'},{revision:-1},{demo:false}])
    assert.equal(reviewArgs(false,false,{},{...save,...patch}),undefined)
  const decision={action:'reviewed',reference:randomUUID(),revision:2}
  assert.ok(reviewArgs(true,false,{},decision))
  assert.equal(reviewArgs(false,false,{},decision),undefined)
  assert.equal(reviewArgs(true,false,{},save),undefined)
  assert.equal(reviewArgs(true,false,{},{...decision,actor:randomUUID()}),undefined)
  assert.equal(reviewArgs(true,true,{page:'0'},null),undefined)
})
