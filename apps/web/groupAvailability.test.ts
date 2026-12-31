import test from 'node:test'
import assert from 'node:assert/strict'
import { groupAvailability,availabilityCheckedLabel } from './src/features/groupAvailability'

function row(booked:number,held=0,capacity=100,state='Filling up'){
 return {booked,held,capacity,remaining:capacity-booked-held,state}
}
test('real reserved occupancy thresholds are distinct from departure confirmation',()=>{
 for(const [booked,label] of [[0,'Open for booking'],[1,'Accepting travellers'],[40,'Accepting travellers'],[41,'Filling up'],[75,'Filling up'],[76,'Few seats left'],[99,'Few seats left'],[100,'Fully booked']] as const){
   const result=groupAvailability(row(booked))
   assert.equal(result.availability,label);assert.equal(result.percent,booked)
   assert.equal(result.canHold,booked<100)
   assert.equal(result.operational,'Awaiting full-batch confirmation')
 }
 assert.equal(groupAvailability(row(1,0,12)).percent,100/12)
 assert.equal(groupAvailability(row(99,0,101)).availability,'Few seats left')
 assert.equal(groupAvailability(row(999,0,1000)).percent,99.9)
})
test('temporary holds consume availability, never count as confirmed reservations',()=>{
 const partial=groupAvailability(row(25,50))
 assert.equal(partial.percent,25);assert.equal(partial.availability,'Accepting travellers');assert.equal(partial.canHold,true)
 const held=groupAvailability(row(0,100))
 assert.equal(held.percent,0);assert.equal(held.occupancy,'Open for booking');assert.equal(held.availability,'Temporarily unavailable')
 assert.equal(held.operational,'Awaiting full-batch confirmation');assert.equal(held.canHold,false)
 const nearly=groupAvailability(row(95,5))
 assert.equal(nearly.percent,95);assert.equal(nearly.availability,'Temporarily unavailable');assert.equal(nearly.canHold,false)
})
test('closed, cancelled and malformed inventory cannot invite reservations',()=>{
 const full=groupAvailability(row(100,0,100,'Confirmed'))
 assert.equal(full.availability,'Fully booked');assert.equal(full.operational,'Demo departure confirmed');assert.equal(full.canHold,false)
 const cancelled=groupAvailability(row(25,0,100,'Cancelled'))
 assert.equal(cancelled.availability,'Cancelled');assert.equal(cancelled.operational,'Departure cancelled');assert.equal(cancelled.canHold,false)
 const completed=groupAvailability(row(100,0,100,'Completed'))
 assert.equal(completed.availability,'Closed');assert.equal(completed.canHold,false)
 const unexpected=groupAvailability(row(25,0,100,'Pending'))
 assert.equal(unexpected.availability,'Availability unavailable');assert.equal(unexpected.canHold,false)
 for(const bad of [row(101),row(-1),row(0,0,0),row(0.5),{...row(5),remaining:90}]){
  assert.equal(groupAvailability(bad).availability,'Availability unavailable')
  assert.equal(groupAvailability(bad).canHold,false)
 }
})
test('availability check timestamp is explicit and formatted in India time only when known',()=>{
 assert.equal(availabilityCheckedLabel(null),null)
 assert.equal(availabilityCheckedLabel(Number.NaN),null)
 assert.match(availabilityCheckedLabel(Date.parse('2027-01-01T16:00:00Z'))!,/IST$/)
})