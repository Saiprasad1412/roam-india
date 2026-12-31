import test from 'node:test'
import assert from 'node:assert/strict'
import {departureDate,maxHoldSeats,canHoldSeats,availabilityLabel,seatSelectionPercent,holdTimeRemaining} from './src/features/departureSchedule'
test('departure date uses India timezone and clear calendar labels',()=>{
 const date=departureDate('2027-01-14')
 assert.equal(date.day,'14')
 assert.match(date.month,/Jan.*2027/)
 assert.equal(date.weekday,'Thursday')
 assert.match(date.full,/14 January,? 2027/)
})
test('seat selection is bounded by server remaining and hold limit, not invented occupancy',()=>{
 assert.equal(maxHoldSeats(17),12)
 assert.equal(maxHoldSeats(2),2)
 assert.equal(maxHoldSeats(0),0)
 assert.equal(canHoldSeats(2,3),false)
 assert.equal(canHoldSeats(12,1.5),false)
 assert.equal(canHoldSeats(2,2),true)
 assert.equal(seatSelectionPercent(10,2),20)
 assert.equal(seatSelectionPercent(1,2),0)
 assert.equal(availabilityLabel(0),'Unavailable')
 assert.equal(availabilityLabel(3),'Limited seats')
 assert.equal(availabilityLabel(4),'Available')
})
test('countdown follows the actual server expiry',()=>{
 const expires='2027-01-01T00:10:00.000Z';const start=Date.parse('2027-01-01T00:00:00.000Z')
 assert.equal(holdTimeRemaining(expires,start),'10:00')
 assert.equal(holdTimeRemaining(expires,start+599500),'0:01')
 assert.equal(holdTimeRemaining(expires,start+600000),null)
 assert.equal(holdTimeRemaining('invalid',start),null)
})