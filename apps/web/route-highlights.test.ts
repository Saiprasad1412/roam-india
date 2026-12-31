import test from 'node:test'
import assert from 'node:assert/strict'
import {highlightLabel,routeHighlights} from './src/features/routeHighlights'
test('route highlight labels use actual sightseeing rather than generic logistics',()=>{
 assert.equal(highlightLabel({title:'Travel & transfers',description:'Road return to Visakhapatnam'}),null)
 assert.equal(highlightLabel({title:'Drive to Murudeshwar',description:'Drive to Murudeshwar; visit the Shiva statue precinct'}),'Shiva statue precinct')
 assert.equal(highlightLabel({title:'Pickup',description:'Pickup; RK Beach promenade'}),'RK Beach promenade')
 assert.deepEqual(routeHighlights({itinerary:[{day:1,title:'Explore',activities:[],overnight:'None',sights:[{title:'Warangal Fort',description:'Warangal Fort'},{title:'Travel & transfers',description:'Evening return'},{title:'Warangal Fort',description:'Warangal Fort'}]}]}),['Warangal Fort'])
})