import test from 'node:test'
import assert from 'node:assert/strict'
import {packageText} from './src/features/packageLocale'
import {packageEstimate} from './src/features/packagePricing'
import {availabilityLabel} from './src/features/departureSchedule'
test('Package labels and simulated booking caveats use Telugu without changing source data',()=>{
 for(const key of ['Choose your travel style','Price breakdown','Estimated package subtotal','Doorstep pickup quote required','Your itinerary, day by day','Upcoming departures','DEMO · SIMULATED INVENTORY','Print / Save as PDF','Source details remain in English; translated interface only.','Pickup in','Choose 1-12 travellers.']){
  assert.equal(packageText('en',key),key)
  assert.match(packageText('te',key),/[\u0c00-\u0c7f]/,key)
 }
 for(const source of ['Araku Valley · Borra Caves','Essential','Comfort','Luxury','₹5,999','2027-03-14','Published English operator terms'])assert.equal(packageText('te',source),source)
})
test('Presentation preserves exact price, availability and hold expiry values',()=>{
 const estimate=packageEstimate(5999,2)
 assert.equal(estimate?.subtotal,11998)
 assert.equal(availabilityLabel(1),'Limited seats')
 assert.match(packageText('te',availabilityLabel(1)),/[\u0c00-\u0c7f]/)
 const expiry='14/01/2027, 15:04:00 IST.'
 assert.ok(packageText('te','Demo hold expires '+expiry).endsWith(expiry))
 assert.match(packageText('te','Demo hold status: active'),/[\u0c00-\u0c7f]/)
})
