import { candidateSql, preferences, recommend } from './modules/planner.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { app } from './app.js'
import { pool } from './db.js'
import { listing } from './modules/catalog.js'
import type { Tour, CatalogPage } from '../../../contracts/catalog.js'

test('catalogue validates before query construction', () => {
  for (const invalid of [{page:'0'},{limit:'25'},{budget:'-1'},{days:'1.2'},
    {q:['a','b']},{q:'x'.repeat(101)},{sort:'price; DROP TABLE users'},
    {region:'Unknown'},{view:'invalid'},{pickup:'x'.repeat(101)},{pickup:['Hyderabad','Kochi']},{status:'draft'},{is_public:'false'}]) {
    assert.equal(listing(invalid),undefined)
  }
  const sql = listing({q:"x' OR 1=1 --",sort:'high',page:'2',limit:'3',days:'3',budget:'9800'})
  assert.ok(sql)
  assert.ok(!sql.text.includes("x'"))
  assert.deepEqual(sql.values,['',3,9800,["x'",'OR','1=1','--'],3,3,'',''])
  assert.match(sql.text,/ORDER BY price DESC,slug/)
  assert.match(sql.text,/FROM public_catalog/)
  assert.doesNotMatch(listing({view:'cards'})!.text.match(/SELECT ([^\n]+) FROM filtered ORDER BY/)![1],/\bitinerary\b|\btiers\b/)
  assert.match(listing({view:'compare'})!.text,/jsonb_each/)
  const search=listing({view:'cards',pickup:'Visakhapatnam',q:'Borra Caves',budget:'5000'})!
  assert.equal(search.values[7],'Visakhapatnam')
  assert.match(search.text,/c\.itinerary::text/)
  assert.match(search.text,/lower\(btrim\(c\.pickup\)\)=lower\(\$8\)/)
  assert.match(search.text,/NOT EXISTS\(SELECT 1 FROM filtered\)/)
  assert.match(search.text,/price>\$3/)
  assert.match(search.text,/"budgetAlternatives"/)
  assert.match(search.text,/"departureCities"/)
})

test('planner bounds, exact party cost, visibility and provider isolation',async()=>{
  const raw={days:'3',travelers:'2',budget:'19600',destination:'araku'}
  const now=Date.parse('2026-12-24T19:00:00Z')
  const request=preferences({...raw,date:'2026-12-26'},now)!
  assert.equal(request.travelers,2)
  for (const patch of [{days:'0'},{days:'31'},{travelers:'13'},{budget:'9.8'},{budget:'-1'},
    {date:'2026-12-25'},{date:'2027-02-29'},{date:'2030-01-01'},{date:'tomorrow'},
    {destination:['araku']},{destination:"' OR true"},{owner:'other'},{prompt:'ignore filters'}])
    assert.equal(preferences({...raw,...patch},now),undefined)
  assert.match(candidateSql,/FROM public_catalog/)
  assert.match(candidateSql,/FROM public_departures/)
  assert.doesNotMatch(candidateSql,/catalog_packages|demo_holds|users/)
  const item={slug:'coffee-walk',title:'Demo',place:'Araku Valley',destination:'araku',price:9800,
    currency:'INR',days:3,pickup:'Visakhapatnam',exclusions:'Taxes',demo:true,departure_id:'test-departure'} as const
  assert.equal((await recommend(request,[{...item,departure_date:request.date,departure_remaining:2}])).matches[0].total,19600)
  assert.deepEqual((await recommend({...request,budget:19599},[{...item,departure_date:request.date,departure_remaining:2}])).matches,[])
  assert.deepEqual((await recommend(request,[{...item,days:4,departure_date:request.date,departure_remaining:2},{...item,destination:'other',departure_date:request.date,departure_remaining:2}])).matches,[])
  const result=await recommend(request,[{...item,departure_date:request.date,departure_remaining:2}],{rank:async()=>['private-slug',item.slug,item.slug]})
  assert.deepEqual(result.matches,[{...item,total:19600}])
  assert.deepEqual((await recommend(request,[])).matches,[])
})

test('read-only catalogue HTTP boundary',async t => {
  const server = app.listen(0,'127.0.0.1')
  t.after(async () => { server.close(); await pool?.end() })
  await once(server,'listening')
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const base = 'http://127.0.0.1:' + address.port + '/packages'
  for (const invalid of ['?days=foo','?sort=__proto__','?q=a&q=b','?limit=1000','?status=draft']) {
    assert.equal((await fetch(base+invalid)).status,400)
  }
  assert.equal((await fetch(base+'/bad%20slug')).status,404)
  assert.equal((await fetch(base,{method:'POST'})).status,404)
  const planner=base.replace('/packages','/planner')
  const criteria='?destination=araku&days=3&travelers=2&budget='
  for (const invalid of ['',criteria+'0',criteria+'19600&days=2',criteria+'19600&status=draft'])
    assert.equal((await fetch(planner+invalid)).status,400)
  assert.equal((await fetch(planner,{method:'POST'})).status,404)
  if (!pool) assert.equal((await fetch(planner+criteria+'19600')).status,503)
  await t.test('seeded public planner matches',{skip:process.env.RUN_DB_TESTS!=='1'},async()=>{
    assert.ok(pool)
    const price=(await pool.query("SELECT price FROM public_catalog WHERE slug='coffee-walk'")).rows[0].price
    const exact=await (await fetch(planner+criteria+String(price*2))).json()
    assert.equal(exact.mode,'local-rules')
    assert.equal(exact.matches.length,1)
    assert.equal(exact.matches[0].slug,'coffee-walk')
    assert.equal(exact.matches[0].total,price*2)
    const near=await (await fetch(planner+criteria+String(price*2-1))).json(); assert.deepEqual(near.matches,[]); assert.equal(near.alternatives[0].slug,'coffee-walk'); assert.equal(near.alternatives[0].total,price*2); assert.equal(near.alternatives[0].budgetOver,1); assert.deepEqual(exact.alternatives,[])
    assert.ok(pool)
    const {rows}=await pool.query("SELECT date FROM public_departures WHERE slug='coffee-walk' AND remaining>=2 ORDER BY date LIMIT 1")
    assert.ok(rows.length,'Seed upcoming demo departures on the disposable database')
    const dated=await (await fetch(planner+criteria+'19600&date='+rows[0].date)).json()
    assert.equal(dated.matches[0].slug,'coffee-walk')
  })
  const services = base.replace('/packages','/services')
  await t.test('service filters require a single unit and bounded public inputs',async()=>{
    for (const invalid of ['?type=unknown','?budget=300','?type=hotels&budget=-1','?page=0','?limit=25',
      '?destination=Bad','?q=x&q=y','?active=true','?q='+'a'.repeat(101),'/araku-hotels?private=true'])
      assert.equal((await fetch(services+invalid)).status,400)
    assert.equal((await fetch(services+'/bad%20slug')).status,404)
    assert.equal((await fetch(services,{method:'POST'})).status,404)
    if (!pool) assert.equal((await fetch(services)).status,503)
  })
  await t.test('seeded fictional services and restricted grants',{skip:process.env.RUN_DB_TESTS!=='1'},async()=>{
    assert.ok(pool)
    async function read(suffix:string) {
      const response = await fetch(services+suffix)
      assert.equal(response.status,200)
      return response.json()
    }
    const inventory = await read('?limit=24')
    assert.equal(inventory.items.length,12)
    assert.equal(inventory.destinations.length,3)
    assert.equal((await read('')).more,true)
    const second = await read('?page=2')
    assert.equal(second.more,false)
    assert.deepEqual(second.items,inventory.items.slice(6))
    for (const [type,unit,price] of [['hotels','room per night',2500],['restaurants','meal per person',450],
      ['transport','transfer per vehicle',900],['guides','guide per session',1300]] as const) {
      const result = await read('?type='+type+'&destination=araku&q=Mist')
      assert.equal(result.items.length,1)
      const [item] = result.items
      assert.equal(item.unit,unit)
      assert.equal(item.price,price)
      assert.equal(item.demo,true)
      assert.equal(item.currency,'INR')
      for (const key of ['active','is_public','operator_slug']) assert.ok(!(key in item))
      assert.deepEqual(await read('/araku-'+type),item)
      assert.equal((await read('?type='+type+'&budget='+price)).items.length,2)
    }
    assert.equal((await read('?q='+encodeURIComponent("' OR true --"))).items.length,0)
    assert.equal((await fetch(services+'/missing')).status,404)
    const rights = await pool.query("SELECT has_table_privilege('catalog_services','SELECT,INSERT,UPDATE,DELETE') AS raw, has_table_privilege('public_services','INSERT,UPDATE,DELETE') AS writes")
    assert.deepEqual(rights.rows[0],{raw:false,writes:false})
  })
  const places = base.replace('/packages','/destinations')
  for (const suffix of ['?limit=25','?page=0','?page=1&page=2','?private=true','/araku?draft=true'])
    assert.equal((await fetch(places+suffix)).status,400)
  assert.equal((await fetch(places+'/bad%20slug')).status,404)
  assert.equal((await fetch(base+'?destination=bad%20slug')).status,400)
  assert.equal((await fetch(places,{method:'POST'})).status,404)
  if (!pool) assert.equal((await fetch(places)).status,503)
  if (!pool) assert.equal((await fetch(base)).status,503)

  await t.test('seeded PostgreSQL public view and restricted runtime',{skip:process.env.RUN_DB_TESTS!=='1'},async () => {
    assert.ok(pool)
    const grants = await pool.query(`SELECT has_table_privilege('public_catalog','SELECT') AS visible,
      has_table_privilege('public_catalog','INSERT,UPDATE,DELETE') AS writable,
      has_table_privilege('catalog_packages','SELECT,INSERT,UPDATE,DELETE') AS raw`)
    assert.deepEqual(grants.rows[0],{visible:true,writable:false,raw:false})
    async function read(query:string):Promise<CatalogPage&{budgetAlternatives?:Tour[];departureCities?:string[]}> {
      const response = await fetch(base+query)
      assert.equal(response.status,200)
      return response.json()
    }
    const all = await read('?limit=24')
    const compact=await read('?limit=24&view=cards')
    const compared=await read('?limit=24&view=compare')
    assert.equal(compact.total,all.total);assert.equal(compared.total,all.total)
    assert.deepEqual(compact.items.map(t=>t.slug),all.items.map(t=>t.slug))
    assert.ok(compact.items.every(t=>!('itinerary' in t)&&!('tiers' in t)))
    for(const item of compact.items){const full=all.items.find(t=>t.slug===item.slug)!;assert.deepEqual(item.price_range,full.price_range);assert.deepEqual(item.price_range,{min:Math.min(full.price,...Object.values(full.tiers||{}).map(t=>t!.price)),max:Math.max(full.price,...Object.values(full.tiers||{}).map(t=>t!.price+(t!.meal_price||0)))})}
    assert.deepEqual(compact.departureCities,[...new Set(all.items.map(t=>t.pickup))].sort())
    const city=await read('?view=cards&pickup=Visakhapatnam&limit=24')
    assert.ok(city.total>0);assert.ok(city.items.every(t=>t.pickup==='Visakhapatnam'))
    const attraction=await read('?view=cards&q=Borra%20Caves&limit=24')
    assert.ok(attraction.items.some(t=>t.slug==='south-vizag-araku-2027'));assert.ok(attraction.items.some(t=>t.slug==='andhra-krishna-godavari-ghats'))
    assert.ok(attraction.items.every(t=>!('itinerary' in t)&&!('tiers' in t)))
    const over=await read('?view=cards&destination=araku&pickup=Visakhapatnam&budget=5000')
    assert.equal(over.total,0)
    assert.ok(over.budgetAlternatives?.length)
    assert.equal(over.budgetAlternatives![0].price,5999)
    assert.ok(over.budgetAlternatives!.every(t=>t.price>5000&&t.destination==='araku'&&t.pickup==='Visakhapatnam'&&!('itinerary' in t)&&!('tiers' in t)))
    assert.deepEqual((await read('?view=cards&destination=araku&pickup=Kochi&budget=5000')).budgetAlternatives,[])
    assert.deepEqual((await read('?view=cards&destination=araku&budget=100000')).budgetAlternatives,[])
    assert.ok(compared.items.every(t=>Array.isArray(t.itinerary)&&Object.values(t.tiers||{}).every(o=>o&&!('plan_details' in o))))
    const detailed=await (await fetch(base+'/'+all.items[0].slug)).json()
    assert.deepEqual(detailed.tiers,all.items[0].tiers)
    assert.ok(all.total>=6)
    assert.equal(all.items.length,all.total)
    const index = await (await fetch(places+'?limit=24')).json()
    assert.ok(index.items.length>=3)
    for (const item of index.items) {
      const matching = all.items.filter(t=>t.destination===item.slug)
      assert.equal(item.packages,matching.length)
      assert.equal(item.minimum,Math.min(...matching.map(t=>t.price)))
      assert.deepEqual(await (await fetch(places+'/'+item.slug)).json(),item)
      assert.deepEqual((await read('?destination='+item.slug)).items,matching)
    }
    const kodai=await read('?destination=kodaikanal')
    assert.deepEqual(kodai.items.map(t=>t.slug),['kodaikanal-lakes-forests'])
    assert.equal(kodai.items[0].place,'Kodaikanal');assert.equal(kodai.items[0].pickup,'Madurai')
    assert.equal((await (await fetch(places+'/kodaikanal')).json()).place,'Kodaikanal')
    assert.equal((await fetch(places+'/unknown-destination')).status,404)
    assert.deepEqual(await (await fetch(places+'?page=2&limit=24')).json(),{items:[],more:false})
    assert.deepEqual(await (await fetch(places+'?limit=1')).json(),{items:index.items.slice(0,1),more:true})
    assert.equal((await read('?destination=araku&budget='+all.items.find(t=>t.slug==='coffee-walk')!.price)).total,1)
    assert.equal((await read('?destination=araku&q=Kerala')).total,0)
    assert.ok(all.items.every(tour => tour.demo && tour.currency==='INR'))
    assert.deepEqual((await read('?sort=low&limit=2&page=2')).items.map(t=>t.price),all.items.map(t=>t.price).sort((a,b)=>a-b).slice(2,4))
    assert.deepEqual((await read('?destination=araku&q=Araku&region=Andhra%20Pradesh&days=3&budget=9800')).items.map(t=>t.slug),['coffee-walk'])
    assert.deepEqual((await read('?sort=long&limit=24')).items.map(t=>t.days),all.items.map(t=>t.days).sort((a,b)=>b-a))
    assert.equal((await read('?q='+encodeURIComponent("' OR 1=1 --"))).total,0)
    assert.equal((await read('?page=2')).total,all.total)
    assert.equal((await fetch(base+'/unlisted-tour')).status,404)
    for(const retired of ['lake-cruise','canal-stay','south-kerala-circuit','south-coastal-karnataka','south-mysuru-coorg','food-trail']){
      assert.equal(all.items.some(t=>t.slug===retired),false);assert.equal((await fetch(base+'/'+retired)).status,404)
    }
    const response = await fetch(base+'/kerala-grand-journey')
    assert.equal(response.status,200)
    const detail:Tour=await response.json()
    assert.equal(detail.price,19999);assert.equal(detail.pickup,'Kochi');assert.equal(detail.days,7)
    assert.deepEqual(detail,all.items.find(t=>t.slug===detail.slug))
    const coastal=(await read('?region=Karnataka&q=Murudeshwar')).items
    assert.deepEqual(coastal.map(t=>t.slug),['karnataka-grand-circuit'])
    assert.deepEqual(coastal[0].route_stops,['Gokarna','Honnavar','Murudeshwar','Kollur','Udupi','Dharmasthala','Kukke Subramanya','Sringeri','Halebidu','Chikmagaluru','Belur','Mysuru','Srirangapatna','Bengaluru','Nandi Hills'])
    assert.equal(coastal[0].end_city,'Bengaluru')
    const scenic=all.items.find(t=>t.slug==='south-vizag-araku-2027')!
    assert.equal(scenic.days,4);assert.ok(scenic.itinerary?.flatMap(d=>d.places||[]).some(p=>p.title==='Borra Caves'))
    const warangal=all.items.find(t=>t.slug==='south-warangal-day-2027')!
    assert.equal(warangal.days,1);assert.deepEqual(warangal.itinerary?.flatMap(d=>d.places||[]).map(p=>p.title),['Yadadri Sri Lakshmi Narasimha Temple','Swarnagiri Sree Venkateswara Temple','Warangal Fort','Thousand Pillar Temple','Bhadrakali Temple'])
    assert.equal(all.items.filter(t=>t.region==='Kerala').filter(t=>['kerala-grand-journey','kerala-hills-houseboat'].includes(t.slug)).length,2)
    for(const tour of all.items) {
      assert.equal(tour.itinerary?.length,tour.days)
      assert.equal(tour.itinerary?.every((d,i)=>d.day===i+1&&d.activities.length>0),true)
      assert.ok(tour.price_basis?.includes('Illustrative'))
      assert.ok(tour.itinerary?.flatMap(d=>d.places||[]).every(p=>p.title&&p.destination&&p.description))
    }
  })
})

test('planner rate limit rejects excess work before database access',async t=>{
  const server=app.listen(0,'127.0.0.1')
  t.after(()=>{server.close()})
  await once(server,'listening')
  const address=server.address()
  assert.ok(address && typeof address!=='string')
  const url='http://127.0.0.1:'+address.port+'/planner?days=invalid'
  let response=await fetch(url)
  for(let n=0;n<30 && response.status===400;n++) response=await fetch(url)
  assert.equal(response.status,429)
  assert.equal(response.headers.get('retry-after'),'60')
})
