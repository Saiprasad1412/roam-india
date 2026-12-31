import test from 'node:test'
import assert from 'node:assert/strict'
import {relatedMatch, findRelated} from './src/features/relatedMatch'
const araku={slug:'coffee-walk',region:'Andhra Pradesh' as const,destination:'araku',days:3,pickup:'Visakhapatnam',end_city:'Visakhapatnam',route_stops:['Visakhapatnam','Araku Valley','Visakhapatnam'],place:'Araku Valley'}
test('related comparisons only expose same destination or overlapping route with similar duration',()=>{
 const a={...araku,route_stops:[...araku.route_stops]}
 const hill={...a,slug:'hill-trails',days:4}
 const vizag={...a,slug:'south-vizag-araku',destination:'vizag',route_stops:['Visakhapatnam','Borra Caves','Araku Valley','Visakhapatnam']}
 const unrelated={...a,slug:'other',destination:'vizag',route_stops:['Visakhapatnam','RK Beach','Visakhapatnam']}
 assert.equal(relatedMatch(a,hill)?.reason,'Same destination')
 assert.equal(relatedMatch(a,vizag)?.reason,'Overlapping sightseeing route')
 assert.equal(relatedMatch(a,unrelated),null)
 assert.equal(relatedMatch(a,{...hill,days:10}),null)
 assert.equal(relatedMatch(a,{...hill,region:'Kerala'}),null)
 assert.equal(relatedMatch(a,a),null)
 assert.deepEqual(findRelated(a,[a,hill,vizag,unrelated]).map(x=>x.candidate.slug),['hill-trails','south-vizag-araku'])
})