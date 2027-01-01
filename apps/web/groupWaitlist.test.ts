import test from 'node:test'
import assert from 'node:assert/strict'
import {canJoinWaitlist,parseWaitlist,waitlistActive,waitlistOpportunity,waitlistMessage,waitlistStatuses} from './src/features/groupWaitlist'
const base={capacity:12,booked:4,held:5,remaining:3,state:'Filling up'}
test('next-trip interest is one seat and only available when the current valid batch is full',()=>{
 assert.equal(waitlistOpportunity(base),false)
 const full={...base,booked:7,held:5,remaining:0}
 assert.equal(waitlistOpportunity(full),true)
 assert.equal(canJoinWaitlist(full,1),true)
 for(const seats of [0,2,3.5,13,NaN])assert.equal(canJoinWaitlist(full,seats),false)
 assert.equal(canJoinWaitlist({...full,state:'Cancelled'},1),false)
 assert.equal(canJoinWaitlist({...full,booked:12,held:0,state:'Confirmed'},1),true)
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

