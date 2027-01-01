import test from 'node:test'
import assert from 'node:assert/strict'
import {publicTravelLabel} from './src/features/travelPublicLocale'
import {groupAvailability} from './src/features/groupAvailability'
import {waitlistMessage} from './src/features/groupWaitlist'
test('all group availability and operational labels retain English identity and have Telugu presentation',()=>{
 const labels=['Open for booking','Accepting travellers','Filling up','Few seats left','Fully booked','Temporarily unavailable','Cancelled','Closed','Availability unavailable','Tentative departure','Demo departure confirmed','Departure cancelled','Demo departure completed','Departure status unavailable','Held','Reserved','Expired','Batch cancelled']
 for(const label of labels){assert.equal(publicTravelLabel('en',label),label);assert.match(publicTravelLabel('te',label),/[\u0c00-\u0c7f]/)}
 assert.equal(groupAvailability({capacity:10,booked:0,held:10,remaining:0,state:'Filling up'}).availability,'Temporarily unavailable')
 for(const message of Object.values(waitlistMessage))assert.match(publicTravelLabel('te',message),/[\u0c00-\u0c7f]/)
})
test('service labels and demo disclaimer translated, unknown dynamic names preserved',()=>{
 for(const label of ['Hotels & stays','Restaurants & dining','Local transport','Local guides','Illustrative prices exclude taxes. Fictional listings for planning only; no live availability or reservations.'])assert.match(publicTravelLabel('te',label),/[\u0c00-\u0c7f]/)
 assert.equal(publicTravelLabel('te','Dynamic catalogue provider'), 'Dynamic catalogue provider')
})
