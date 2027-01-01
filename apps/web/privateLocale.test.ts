import test from 'node:test'
import assert from 'node:assert/strict'
import {privateText} from './src/features/privateLocale'
import {itineraryError} from './src/features/customItinerary'
test('native Telugu private UI messages and exact English fallback; no arbitrary user content transformation',()=>{
 for(const label of ['Saved journeys','Undo','Your account session ended. Sign in to update its wishlist.','Create a custom trip','Travelers','Add each stop and choose a trip length from 1 to 14 days.','Your day-by-day plan','Copy selected summary','Profile saved.','Travel collections']){
  assert.equal(privateText('en',label),label)
  assert.match(privateText('te',label),/[\u0c00-\u0c7f]/,label)
 }
 assert.equal(privateText('te','My private location text'),'My private location text')
 const error=itineraryError([{stop:'not selected',attractions:[]}],1,['Hyderabad'])
 assert.match(privateText('te',error),/[\u0c00-\u0c7f]/)
 assert.equal(privateText('en',error),error)
})
