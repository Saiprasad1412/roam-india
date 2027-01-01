import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { app } from './app.js'
import { pool } from './db.js'
import { validPlan, indiaToday } from './modules/trips.js'
import type { Trip } from '../../../contracts/trips.js'

const plan = {destination:'Kerala',slug:'lake-cruise',date:'2099-05-10',travelers:2,
  stay:'Flexible',meals:'Vegetarian',transport:'Private',notes:'Slow pace'}
const add = {action:'create',plan}

test('trip dates cross midnight in India and reject calendar rollover',()=>{
  assert.equal(indiaToday(Date.parse('2026-12-24T18:29:59Z')),'2026-12-24')
  assert.equal(indiaToday(Date.parse('2026-12-24T18:30:00Z')),'2026-12-25')
  for (const date of ['2026-12-23','2026-12-24','2027-02-29','2027-04-31','2099-05-10T00:00Z','bad']) {
    assert.equal(validPlan({...plan,date},'2026-12-24'),false)
  }
  assert.ok(validPlan({...plan,date:'2028-02-29'},'2026-12-24'))
})

test('customer preferences, limits and server-owned fields',()=>{
  assert.ok(validPlan(plan))
  assert.ok(validPlan({...plan,slug:null,travelers:12,notes:'a'.repeat(500)}))
  for (const patch of [{travelers:0},{travelers:13},{travelers:1.5},{travelers:'2'},
    {destination:' '},{stay:'unknown'},{meals:null},{transport:[]},{notes:'x'.repeat(501)},
    {user_id:randomUUID()},{estimate:0},{price:1},{slug:"' OR true"}]) {
    assert.equal(validPlan({...plan,...patch}),false)
  }
})

test('trips HTTP boundary',async t => {
  const server = app.listen(0,'127.0.0.1')
  t.after(async () => { server.close(); await pool?.end() })
  await once(server,'listening')
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const port = address.port
  const origin = process.env.WEB_ORIGIN || 'http://localhost:3000'
  function request(cookie='',body?:object,path='trips',site=origin,header='1') {
    return fetch('http://127.0.0.1:'+port+'/auth/'+path,{
      method:body ? 'POST':'GET',body:JSON.stringify(body),
      headers:{cookie,origin:site,'x-travel-request':header,'content-type':'application/json'},
    })
  }
  assert.equal((await request()).status,401)
  assert.equal((await request('',add)).status,401)
  assert.equal((await request('',add,'trips','https://example.invalid')).status,403)
  assert.equal((await request('',add,'trips',origin,'')).status,403)

  await t.test('PostgreSQL ownership, persistence, estimates and deletion',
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
      async function read(response:Response):Promise<Trip[]> {
        assert.equal(response.status,200)
        return response.json()
      }
      assert.equal((await request(a,{...add,userId:randomUUID()})).status,400)
      assert.equal((await request(a,{action:'create',plan:{...plan,estimate:1}})).status,400)
      assert.equal((await request(a,{action:'create',plan:{...plan,slug:'unlisted-trip'}})).status,404)
      const {rows:[tour]}=await pool.query('SELECT slug,price,place FROM public_catalog WHERE region= ORDER BY slug LIMIT 1',['Kerala'])
      assert.ok(tour)
      const livePlan={...plan,slug:tour.slug,destination:tour.place}
      const [draft] = await read(await request(a,{action:'create',plan:livePlan}))
      assert.equal(draft.estimate,draft.price!*2)
      assert.equal(draft.price,tour.price)
      assert.equal(draft.destination,tour.place)
      assert.equal(draft.date,plan.date)
      const path = 'trips?id='+draft.id
      const update = {action:'update',plan:{...livePlan,travelers:3}}
      const del = {action:'delete'}
      assert.deepEqual(await read(await request(b)),[])
      for (const body of [undefined,update,del]) assert.equal((await request(b,body,path)).status,404)
      assert.equal((await request(a,{},'logout')).status,204)
      assert.equal((await request(a)).status,401)
      const again = await signIn(first,false)
      assert.deepEqual(await read(await request(again,undefined,path)),[draft])
      assert.equal((await read(await request(again,update,path)))[0].estimate,draft.price!*update.plan.travelers)
      const custom = await read(await request(again,{action:'update',plan:{...plan,slug:null}},path))
      assert.equal(custom[0].estimate,null)
      assert.equal(custom[0].price,null)
      assert.equal((await request(again,del,path)).status,200)
      assert.deepEqual(await read(await request(again)),[])
      assert.equal((await request(again,undefined,path)).status,404)
      assert.equal((await request(again,update,path)).status,404)
      for (const cookie of [again,b]) await request(cookie,{},'logout')
    })
})

test('custom day itinerary is optional, exact-length, private-only, and rejects invalid stop/attraction shape',()=>{
 const custom={...plan,slug:null,custom_days:2,custom_stops:['Araku Valley','Visakhapatnam']}
 const itinerary=[{stop:'Araku Valley',attractions:['Coffee Museum','Borra Caves']},{stop:'Visakhapatnam',attractions:['RK Beach']}]
 assert.ok(validPlan({...custom,custom_itinerary:itinerary}))
 assert.ok(validPlan({...custom,custom_itinerary:null}))
 assert.ok(validPlan(custom))
 assert.equal(validPlan({...custom,slug:'lake-cruise',custom_itinerary:itinerary}),false)
 for(const bad of [[],[itinerary[0]],[{stop:'Hyderabad',attractions:[]},itinerary[1]],[{stop:'Araku Valley',attractions:['x',' X ']},itinerary[1]],[{stop:'Araku Valley',attractions:['x','y','z','w']},itinerary[1]],[{stop:'Araku Valley',attractions:['a'.repeat(81)]},itinerary[1]],[{...itinerary[0],user_id:randomUUID()},itinerary[1]],[{stop:'Araku Valley',attractions:['bad\u0000text']},itinerary[1]]])assert.equal(validPlan({...custom,custom_itinerary:bad}),false)
 const long={...custom,custom_days:7,custom_itinerary:Array.from({length:7},()=>({stop:'Araku Valley',attractions:['One','Two','Three']}))}
 assert.equal(validPlan(long),false)
})
