import test from 'node:test'
import assert from 'node:assert/strict'
import {initialDayPlan,resizeDayPlan,moveDayPlan,itineraryError,normalizeDayPlan,tripPlanFitsRequest} from './src/features/customItinerary'
import {safeGuestHandoff,restoreGuestHandoff,rememberGuestHandoff,GUEST_PLAN_KEY} from './src/lib/guestPlanHandoff'
import type {PlanInput} from '../../contracts/trips'
const stops=['Hyderabad',' Munnar ']
test('optional day plan or exact duration and selected trimmed stop, no arbitrary third stop',()=>{
 assert.equal(itineraryError(null,3,stops),'')
 const initial=initialDayPlan(3,stops)
 assert.deepEqual(initial.map(day=>day.stop),['Hyderabad','Munnar','Munnar'])
 assert.equal(itineraryError(initial,3,stops),'')
 assert.match(itineraryError(initial,2,stops),/duration/)
 assert.match(itineraryError(initial,3,['Hyderabad']),/Day 2/)
 assert.match(itineraryError([{stop:' Munnar ',attractions:[]}],1,stops),/current route/)
})
test('day entries stay intact until explicit resize, move retains attractions and normalize trims',()=>{
 const plan=[{stop:'Hyderabad',attractions:[' Charminar ']},{stop:'Munnar',attractions:['Lake']}]
 assert.equal(itineraryError(plan,3,stops).includes('duration'),true)
 assert.deepEqual(resizeDayPlan(plan,3,stops).slice(0,2),plan)
 assert.deepEqual(resizeDayPlan(plan,1,stops),[plan[0]])
 assert.deepEqual(moveDayPlan(plan,0,1),[plan[1],plan[0]])
 assert.deepEqual(normalizeDayPlan(plan)?.[0].attractions,['Charminar'])
})
test('attraction length, count, controls, duplicate names and total are strictly bounded',()=>{
 const only=(values:string[])=>[{stop:'Hyderabad',attractions:values}]
 assert.match(itineraryError(only(['']),1,stops),/fill or remove/)
 assert.match(itineraryError(only(['hello\tthere']),1,stops),/fill or remove/)
 assert.match(itineraryError(only(['a'.repeat(81)]),1,stops),/fill or remove/)
 assert.match(itineraryError(only(['Lake',' lake ']),1,stops),/repeated/)
 assert.match(itineraryError(only(['1','2','3','4']),1,stops),/3 attractions/)
 const full=Array.from({length:7},()=>({stop:'Hyderabad',attractions:['A','B','C']}))
 assert.match(itineraryError(full,7,stops),/18 attractions/)
 assert.equal(itineraryError(full.slice(0,6),6,stops),'')
})
test('guest sign-in handoff omits all custom itinerary text, preserves explicit review marker',()=>{
 const plan:PlanInput={destination:'Private route',slug:null,date:'2027-05-01',travelers:1,stay:'Flexible',meals:'Flexible',transport:'Flexible',custom_days:1,custom_stops:['Hyderabad'],custom_itinerary:[{stop:'Hyderabad',attractions:['Private attraction near my house']}]}
 const map=new Map<string,string>()
 Object.defineProperty(globalThis,'sessionStorage',{configurable:true,value:{getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>map.set(k,v)}})
 try{
  assert.equal(rememberGuestHandoff(plan,'/customize'),true)
  assert.ok(!map.get(GUEST_PLAN_KEY)?.includes('Private attraction'))
  assert.equal(safeGuestHandoff(plan,'/customize')?.dayPlanOmitted,true)
  const restored=restoreGuestHandoff('/customize')
  assert.equal(restored?.dayPlanOmitted,true)
  assert.equal(restored?.needsReview,true)
  assert.ok(!restored||!('custom_itinerary' in restored))
 }finally{Reflect.deleteProperty(globalThis,'sessionStorage')}
})

test('draft request checks actual UTF-8 bytes before POST, including long multibyte entries',()=>{
 assert.equal(tripPlanFitsRequest({notes:'short plan'},'create'),true)
 assert.equal(tripPlanFitsRequest({notes:'a'.repeat(4000)},'update'),false)
 assert.equal(tripPlanFitsRequest({notes:String.fromCodePoint(0x1f30f).repeat(1100)},'create'),false)
})
