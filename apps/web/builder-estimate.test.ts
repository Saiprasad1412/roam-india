import test from 'node:test'
import assert from 'node:assert/strict'
import {builderEstimate,doorEstimate} from './src/features/builderEstimate'
test('live builder price mirrors selected service budget and zero for itinerary-only',()=>{
 const base={days:3,travelers:2,stay:'Homestay',transport:'Private'}
 assert.deepEqual(builderEstimate({...base,services:[]}),{low:0,high:0,breakdown:{stay:0,meals:0,transport:0,activities:0}})
 assert.deepEqual(builderEstimate({...base,services:['stay','meals','transport','activities']}),{low:16100,high:23700,breakdown:{stay:3000,meals:3600,transport:9900,activities:2400}})
 const transport=builderEstimate({...base,services:['transport']})!
 assert.equal(transport.breakdown.stay,0);assert.equal(transport.breakdown.meals,0);assert.equal(transport.breakdown.transport,9900)
 assert.equal(builderEstimate({...base,travelers:0,services:[]}),null)
})
test('door transfer estimate is separate and unknown origin band does not invent cost',()=>{
 assert.equal(doorEstimate(2,'unknown'),null)
 assert.deepEqual(doorEstimate(2,'regional'),{low:900,high:6000})
 assert.equal(doorEstimate(13,'regional'),null)
})