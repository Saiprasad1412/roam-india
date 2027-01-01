import test from 'node:test'
import assert from 'node:assert/strict'
import {canJoinWaitlist,parseWaitlist,waitlistActive,waitlistOpportunity,waitlistMessage,waitlistStatuses} from './src/features/groupWaitlist'
const base={capacity:12,booked:4,held:5,remaining:3,state:'Filling up'}
test('waitlist eligibility requires valid filling batch, desired seats strictly beyond current availability, capped at capacity and 12',()=>{
 assert.equal(waitlistOpportunity(base),true)
 assert.equal(canJoinWaitlist(base,3),false)
 assert.equal(canJoinWaitlist(base,4),true)
 assert.equal(canJoinWaitlist(base,12),true)
 for(const seats of [0,1,2,3.5,13,NaN])assert.equal(canJoinWaitlist(base,seats),false)
 assert.equal(canJoinWaitlist({...base,remaining:4},5),false)
 assert.equal(canJoinWaitlist({...base,state:'Closed'},4),false)
 assert.equal(waitlistOpportunity({...base,booked:0,held:0,remaining:12}),false)
 assert.equal(canJoinWaitlist({...base,capacity:20,remaining:11},12),true)
})
test('owner list accepts known statuses with bounded fields and projects no unrelated data',()=>{
 const id='deadbeef-0000-4000-8000-0123456789ab',item={id,departure_id:id,slug:'hill-trails',title:'Araku trails',date:'2027-05-01',seats:4,status:'Waiting',remaining:3}
 assert.deepEqual(parseWaitlist([{...item,private_user:'SECRET'}]),[item])
 for(const status of waitlistStatuses){assert.ok(parseWaitlist([{...item,status}])) ;assert.ok(waitlistMessage[status])}
 assert.equal(waitlistActive('Waiting'),true);assert.equal(waitlistActive('Seats available'),true);assert.equal(waitlistActive('Closed'),true);assert.equal(waitlistActive('Date changed'),true);assert.equal(waitlistActive('Already held/reserved'),true);assert.equal(waitlistActive('Removed'),false)
 assert.equal(parseWaitlist([{...item,status:'Confirmed priority'}]),null)
 assert.equal(parseWaitlist([{...item,seats:13}]),null)
 assert.equal(parseWaitlist([{...item,departure_id:'../private'}]),null)
 assert.deepEqual(parseWaitlist([item,item]),[item])
})
