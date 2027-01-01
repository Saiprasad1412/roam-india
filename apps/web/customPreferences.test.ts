import test from 'node:test'
import assert from 'node:assert/strict'
import type {PlanInput} from '../../contracts/trips'
import {customEstimate,validPlan} from '../api/src/modules/trips'
import {builderEstimate} from './src/features/builderEstimate'
import {cleanCustomPreferences,customPreferenceError,defaultCustomPreferences,guestCustomPreferences,tripDayDate} from './src/features/customPreferences'
import {safeGuestHandoff} from './src/lib/guestPlanHandoff'
const base:PlanInput={destination:'Hyderabad',slug:null,date:'2099-02-27',travelers:7,stay:'Homestay',meals:'Vegan',transport:'Private',custom_days:3,custom_stops:['Hyderabad','Warangal'],custom_services:['stay','meals','transport']}
const p={...defaultCustomPreferences,roomOccupancy:3 as const,roomCount:3,vehicleType:'suv' as const,vehicleCount:2,pickup:'door' as const,return:'route' as const,originCity:'Hyderabad',budget:50000}
test('server validates explicit rooms and vehicles, preserves old default and rejects out-of-capacity inputs',()=>{
 assert.ok(validPlan(base))
 assert.ok(validPlan({...base,custom_preferences:p}))
 for(const prefs of [{...p,roomCount:2},{...p,vehicleCount:1},{...p,roomOccupancy:0},{...p,budget:999},{...p,vehicleType:'none'},{...p,originCity:null},{...p,originCity:'bad\u0000text'},{...p,extra:'ignored'}]){
   assert.equal(validPlan({...base,custom_preferences:prefs}),false)
 }
 assert.equal(validPlan({...base,slug:'coffee-walk',custom_preferences:p}),false)
 assert.equal(validPlan({...base,transport:'Shared',custom_preferences:p}),false)
 assert.equal(validPlan({...base,custom_services:[],custom_preferences:p}),false)
 assert.equal(validPlan({...base,custom_days:1,custom_preferences:p}),false)
})
test('client/server estimate parity for every modular service combination and selected vehicle types',()=>{
 const all=['stay','meals','transport','activities'] as const
 for(let mask=0;mask<16;mask++)for(const vehicleType of ['sedan','suv','minibus'] as const)for(const transport of ['Private','Shared','Self-arranged']){
  const services=all.filter((_,index)=>Boolean(mask&(1<<index)))
  const prefs=cleanCustomPreferences({...p,vehicleType,vehicleCount:null},services,transport,3)
  const input={...base,transport,custom_services:services,custom_preferences:prefs}
  assert.ok(validPlan(input))
  const web=builderEstimate({days:3,travelers:7,services,stay:base.stay,transport,preferences:prefs})
  assert.deepEqual(web,customEstimate(input))
 }
 assert.equal(customEstimate({...base,custom_preferences:p})!.breakdown.stay,9000)
 assert.equal(customEstimate({...base,custom_preferences:p})!.breakdown.transport,27600)
 assert.deepEqual(customEstimate({...base,custom_services:[]}),{low:0,high:0,breakdown:{stay:0,meals:0,transport:0,activities:0}})
})
test('guest handoff retains only bounded preferences and clears city/locality, demands review',()=>{
 const result=safeGuestHandoff({...base,custom_preferences:{...p,originCity:'private secret street'}},'/customize')!
 assert.ok(result.needsReview)
 assert.equal(result.custom_preferences?.originCity,null)
 assert.equal(result.custom_preferences?.pickup,'door')
 assert.equal(result.custom_preferences?.roomCount,3)
 assert.ok(!JSON.stringify(result).includes('private secret street'))
 assert.equal(guestCustomPreferences({...p,vehicleType:'fake'})?.vehicleType,'sedan')
 assert.ok(customPreferenceError({...p,originCity:null},3,7,['stay','transport'],'Private'))
})
test('calendar dates calculated in UTC date-only arithmetic, not browser timezone',()=>{
 assert.equal(tripDayDate('2028-02-28',1),'2028-02-29')
 assert.equal(tripDayDate('2028-02-28',2),'2028-03-01')
 assert.equal(tripDayDate('2027-12-30',3),'2028-01-02')
 assert.equal(tripDayDate('2027-02-29',1),'')
})
