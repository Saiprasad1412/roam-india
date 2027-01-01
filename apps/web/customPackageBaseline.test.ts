import test from 'node:test'
import assert from 'node:assert/strict'
import fixtures from './customBaselineFixtures.json'
import {customSourceLink,parseCustomSource,publishedPackageBaseline,unchangedBaselineSignature,canRestoreBaseline} from './src/features/customPackageBaseline'
import {itineraryError} from './src/features/customItinerary'
import {safeGuestHandoff,rememberGuestHandoff,restoreGuestHandoff,GUEST_PLAN_KEY} from './src/lib/guestPlanHandoff'
import {customerReturn} from './src/lib/customerNavigation'
import type {PlanInput} from '../../contracts/trips'
test('all thirteen actual public itinerary fixtures yield valid independent day plans with exact ordered routes, no copied fixed tier logistics',()=>{
 assert.equal(fixtures.length,13)
 for(const tour of fixtures){
  const baseline=publishedPackageBaseline(tour,tour.slug)!
  assert.ok(baseline,tour.slug)
  assert.deepEqual(baseline.stops,tour.route_stops)
  assert.equal(baseline.days,tour.days)
  assert.equal(itineraryError(baseline.itinerary,baseline.days,baseline.stops),'',tour.slug)
  assert.ok(baseline.itinerary.flatMap(day=>day.attractions).length>0,tour.slug)
  assert.ok(baseline.itinerary.every(day=>day.attractions.every(name=>!/^Travel & transfers|^Pickup|^Breakfast|^Hotel check-in|^Road journey/i.test(name))),tour.slug)
  assert.equal(unchangedBaselineSignature(baseline,baseline.stops,baseline.days,baseline.itinerary),baseline.signature)
 }
 const warangal=publishedPackageBaseline(fixtures.find(t=>t.slug==='south-warangal-day'),'south-warangal-day')!
 assert.equal(warangal.itinerary[0].stop,'Warangal')
 assert.ok(warangal.itinerary[0].attractions.includes('Warangal Fort'))
 const coffee=publishedPackageBaseline(fixtures.find(t=>t.slug==='coffee-walk'),'coffee-walk')!
 assert.ok(coffee.itinerary[0].attractions.includes('Valley viewpoint'))
 assert.equal(coffee.stops.at(-1),'Visakhapatnam')
})
test('invalid/mixed query, wrong source and malformed route are rejected; explicit travelers return safely through login',()=>{
 assert.deepEqual(parseCustomSource(new URLSearchParams('from=coffee-walk&travelers=3')),{slug:'coffee-walk',travelers:3})
 for(const query of ['from=coffee-walk&travelers=13','from=coffee-walk&from=other','from=coffee-walk&tier=Luxury','from=coffee-walk&package=old-city','from=../private','from=coffee-walk&travelers=01'])assert.equal(parseCustomSource(new URLSearchParams(query)),false)
 const path=customSourceLink('coffee-walk',4)!
 assert.equal(customerReturn('?returnTo='+encodeURIComponent(path)),path)
 assert.equal(customerReturn('?returnTo='+encodeURIComponent('/customize?from=coffee-walk&tier=Luxury')),'/account')
 const tour=fixtures[0]
 for(const invalid of [{...tour,demo:false},{...tour,days:15},{...tour,route_stops:[]},{...tour,route_stops:['']},{...tour,itinerary:[]}])assert.equal(publishedPackageBaseline(invalid,tour.slug),null)
 assert.equal(publishedPackageBaseline(tour,'wrong-slug'),null)
})
test('unchanged public baseline fingerprint only persists after guest sign-in; edited private text never persists or re-applies',()=>{
 const tour=fixtures.find(t=>t.slug==='coffee-walk')!
 const baseline=publishedPackageBaseline(tour,tour.slug)!
 const path=customSourceLink(tour.slug,3)!
 const plan:PlanInput={destination:'Araku',slug:null,tier:null,date:'2027-04-20',travelers:3,stay:'Flexible',meals:'Flexible',transport:'Flexible',notes:'PRIVATE NOTE',custom_days:baseline.days,custom_stops:baseline.stops,custom_itinerary:baseline.itinerary}
 const signature=unchangedBaselineSignature(baseline,baseline.stops,baseline.days,baseline.itinerary)
 const safe=safeGuestHandoff(plan,path,Date.now(),signature)!
 assert.equal(safe.baselineSignature,signature);assert.equal(safe.travelers,3)
 assert.ok(!JSON.stringify(safe).includes('PRIVATE NOTE')&&!('custom_itinerary' in safe))
 assert.equal(canRestoreBaseline(baseline,safe.baselineSignature,safe.custom_stops,safe.custom_days),true)
 const edited=[{...baseline.itinerary[0],attractions:['PRIVATE TEXT']},...baseline.itinerary.slice(1)]
 assert.equal(unchangedBaselineSignature(baseline,baseline.stops,baseline.days,edited),undefined)
 assert.equal(canRestoreBaseline(baseline,signature,['Hyderabad'],baseline.days),false)
 const changed=publishedPackageBaseline({...tour,itinerary:tour.itinerary.map((day,i)=>i===1?{...day,sights:[{title:'A different public sight'}]}:day)},tour.slug)!
 assert.equal(canRestoreBaseline(changed,signature,safe.custom_stops,safe.custom_days),false)
 const memory=new Map<string,string>()
 Object.defineProperty(globalThis,'sessionStorage',{configurable:true,value:{getItem:(key:string)=>memory.get(key)??null,setItem:(key:string,value:string)=>memory.set(key,value)}})
 try{
  assert.equal(rememberGuestHandoff(plan,path,signature),true)
  const restored=restoreGuestHandoff(path)!
  assert.equal(restored.baselineSignature,signature)
  assert.ok(!memory.get(GUEST_PLAN_KEY)?.includes('PRIVATE NOTE'))
  assert.equal(rememberGuestHandoff({...plan,custom_itinerary:edited},path),true)
  assert.equal(restoreGuestHandoff(path)?.baselineSignature,undefined)
  assert.ok(!memory.get(GUEST_PLAN_KEY)?.includes('PRIVATE TEXT'))
 }finally{Reflect.deleteProperty(globalThis,'sessionStorage')}
})
