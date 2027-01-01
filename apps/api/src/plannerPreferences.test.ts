import test from 'node:test'
import assert from 'node:assert/strict'
import {candidateSql,alternativeSql,alternativeBudgetCap,preferences,recommend,recommendAlternatives} from './modules/planner.js'
import type {Candidate} from '../../../contracts/planner.js'

const base={days:'3',travelers:'2',budget:'18000'}
const clock=Date.parse('2027-01-01T00:00:00Z')
const coffee:Candidate={slug:'coffee-walk',title:'Araku route',place:'Araku',destination:'araku',price:5999,currency:'INR',days:3,pickup:'Visakhapatnam',exclusions:'Travel to pickup',demo:true,region:'Andhra Pradesh',route_stops:['Visakhapatnam','Araku','Visakhapatnam']}
const wrongRegion:Candidate={...coffee,slug:'other',destination:'munnar',region:'Kerala',pickup:'Kochi',price:5000}
test('planner validates public optional region, destination theme and exact published starting-city filters',()=>{
 const input=preferences({...base,region:'Andhra Pradesh',experience:'nature',pickup:'  Visakhapatnam  '},clock)
 assert.ok(input)
 assert.equal(input.pickup,'Visakhapatnam')
 assert.equal(input.region,'Andhra Pradesh')
 assert.equal(input.experience,'nature')
 for(const extra of [{region:'private-region'},{experience:'fiction'},{pickup:'A\nB'},{pickup:'x'.repeat(101)},{pickup:['Visakhapatnam']},{email:'not-allowed'}])
  assert.equal(preferences({...base,...extra},clock),undefined)
 assert.match(candidateSql,/lower\(btrim\(c\.pickup\)\)=lower\(\$7\)/)
 assert.match(candidateSql,/matched\.theme_matched/)
 assert.match(candidateSql,/FROM public_departures/)
})
test('recommendation checks selected region, theme, exact start city, duration, group budget and published candidate boundary',async()=>{
 const input=preferences({...base,region:'Andhra Pradesh',experience:'nature',pickup:'Visakhapatnam'},clock)!
 const result=await recommend(input,[coffee,wrongRegion,{...coffee,slug:'wrong-city',pickup:'Not Visakhapatnam'},{...coffee,slug:'wrong-duration',days:4},{...coffee,slug:'wrong-theme',destination:'hyderabad',title:'City architecture',place:'Hyderabad',route_stops:['Hyderabad']} ,{...coffee,slug:'over-budget',price:9500}])
 assert.equal(result.matches.length,1)
 assert.equal(result.matches[0].slug,'coffee-walk')
 assert.equal(result.matches[0].total,11998)
 assert.deepEqual(result.matches[0].route_stops,coffee.route_stops)
 assert.deepEqual((await recommend({...input,pickup:'Kochi'},[coffee])).matches,[])
})
test('tier and flexible duration are bounded and actual tier price is enforced',async()=>{
 const requested=preferences({...base,tier:'Comfort',flexibleDays:'1'},clock)!
 assert.equal(requested.tier,'Comfort')
 assert.equal(requested.flexibleDays,1)
 for(const extra of [{tier:'Premium'},{flexibleDays:'2'},{tier:['Comfort']},{flexibleDays:'-1'}])assert.equal(preferences({...base,...extra},clock),undefined)
 const comfort:Candidate={...coffee,tier:'Comfort',price:8500,transport:'Private AC car'}
 const eligible=await recommend(requested,[comfort,{...comfort,slug:'longer',days:4},{...comfort,slug:'too-long',days:5},{...comfort,slug:'wrong-tier',tier:'Essential',price:5999},{...comfort,slug:'too-expensive',price:9001}])
 assert.deepEqual(eligible.matches.map(x=>x.slug),['coffee-walk','longer'])
 assert.equal(eligible.matches[0].total,17000)
 assert.equal((await recommend({...requested,flexibleDays:0},[{...comfort,days:4}])).matches.length,0)
 assert.match(candidateSql,/jsonb_typeof/)
 assert.match(candidateSql,/departure.id AS departure_id/)
})

test('experience evidence follows the actual published circuit, not destination-only assumptions',async()=>{
 const requested=preferences({...base,experience:'coast'},clock)!
 const inland:Candidate={...coffee,slug:'inland',destination:'munnar',title:'Tea slopes',place:'Munnar',route_stops:['Munnar']}
 const coastal:Candidate={...inland,slug:'coastal-circuit',route_stops:['Munnar','Alappuzha backwater','Kochi']}
 const result=await recommend(requested,[inland,coastal,{...inland,slug:'itinerary-proven',theme_matched:true},{...coastal,slug:'not-proven',theme_matched:false}])
 assert.deepEqual(result.matches.map(x=>x.slug),['coastal-circuit','itinerary-proven'])
 assert.ok(result.matches.every(x=>!('theme_matched' in x)))
 assert.match(candidateSql,/c\.itinerary::text/)
})
test('companion is an optional planning context and cannot contradict traveller count',()=>{
 assert.equal(preferences({...base,travelers:'1',companion:'solo'},clock)?.companion,'solo')
 assert.equal(preferences({...base,companion:'solo'},clock),undefined)
 assert.equal(preferences({...base,travelers:'3',companion:'couple'},clock),undefined)
 assert.equal(preferences({...base,companion:'couple'},clock)?.companion,'couple')
 assert.equal(preferences({...base,travelers:'1',companion:'family'},clock),undefined)
 assert.equal(preferences({...base,travelers:'4',companion:'family'},clock)?.travelers,4)
 assert.equal(preferences({...base,companion:'friends'},clock)?.companion,'friends')
 assert.equal(preferences({...base,companion:'senior-certified'},clock),undefined)
 assert.equal(preferences({...base,experience:'food'},clock)?.experience,'food')
})
test('near matches relax exactly one anchored preference with bounded whole-group budget',()=>{
 const request=preferences({...base,budget:'11000',destination:'araku',region:'Andhra Pradesh',experience:'nature'},clock)!
 assert.equal(alternativeBudgetCap(request),13200)
 const rows=[coffee,{...coffee,slug:'boundary',price:6600},{...coffee,slug:'over-cap',price:6601},{...coffee,slug:'duration',price:5400,days:4},{...coffee,slug:'two-changes',days:4},{...coffee,slug:'wrong-place',destination:'other'},{...coffee,slug:'wrong-pickup',pickup:'Other'},{...coffee,slug:'not-demo',demo:false as unknown as true}]
 const near=recommendAlternatives({...request,pickup:'Visakhapatnam'},rows)
 assert.deepEqual(near.map(x=>[x.slug,x.relaxed,x.total,x.budgetOver]),[['coffee-walk','budget',11998,998],['boundary','budget',13200,2200],['duration','duration',10800,0]])
 assert.equal(recommendAlternatives({...request,tier:'Luxury'},rows).length,0)
 assert.deepEqual(recommendAlternatives({...request,destination:'',region:'',experience:''},[{...coffee,price:5000,days:4}]),[])
 assert.match(alternativeSql,/FROM public_departures/)
 assert.match(alternativeSql,/remaining >= \$5/)
 assert.ok(alternativeSql.includes('p.price::bigint*$5<=$11::bigint'))
})
test('alternative region requires selected theme and no selected destination; date capacity never relaxes',async()=>{
 const request=preferences({...base,region:'Andhra Pradesh',experience:'nature',date:'2027-01-02'},clock)!
 const dated={...wrongRegion,title:'Munnar tea gardens',departure_id:'actual-demo-id',departure_date:request.date,departure_remaining:2,theme_matched:true}
 assert.deepEqual(recommendAlternatives(request,[dated]).map(x=>[x.relaxed,x.departureDate]),[['region',request.date]])
 assert.equal(recommendAlternatives({...request,destination:'araku'},[dated]).length,0)
 assert.equal(recommendAlternatives({...request,experience:''},[dated]).length,0)
 assert.equal(recommendAlternatives(request,[{...dated,departure_remaining:1},{...dated,departure_date:'2027-01-03'},{...dated,departure_id:null}]).length,0)
 assert.equal((await recommend({...request,region:'Kerala'},[{...dated,departure_remaining:1}])).matches.length,0)
 assert.equal((await recommend({...request,region:'Kerala'},[dated])).matches[0].departure_id,'actual-demo-id')
 assert.ok(!('departure_remaining' in recommendAlternatives(request,[dated])[0]))
})
