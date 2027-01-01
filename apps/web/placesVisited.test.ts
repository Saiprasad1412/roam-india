import test from 'node:test'
import assert from 'node:assert/strict'
import {placesVisited,attractionGallery} from './src/features/placesVisited'
import {readFileSync} from 'node:fs'
const itinerary=[{day:1,title:'Arrival',overnight:'Town',activities:['Hotel check-in','Tour'],sights:[{title:'Meet coach',description:'Coach'}],places:[{title:'Borra Caves',destination:'Araku Valley',description:'Named cave visit',image_key:'borra-caves',image_label:'Borra Caves'},{title:'Valley viewpoint',destination:'Araku Valley',description:'Scenic stop',access_note:'Weather permitting'}]},{day:2,title:'Return',overnight:'none',activities:['Return'],places:[{title:'borra caves',description:'Repeated'},{title:'Kailasagiri',destination:'Visakhapatnam',description:'Hill viewpoint',image_key:'vizag',image_label:'View from Kailasagiri'}]}]
test('named places count distinct attraction stops grouped by destination, not day schedule or logistics',()=>{
 const result=placesVisited({itinerary} as any)
 assert.equal(result.count,3);assert.deepEqual(result.groups.map(group=>group.places.map(p=>p.title)),[['Borra Caves','Valley viewpoint'],['Kailasagiri']])
 assert.equal(result.groups[0].places[1].access_note,'Weather permitting');assert.deepEqual(result.groups.map(g=>g.destination),['Araku Valley','Visakhapatnam']);assert.ok(!('day' in result.groups[0]))
 assert.deepEqual(placesVisited({itinerary:[{day:1,title:'Arrival',overnight:'Town',activities:['Return'],sights:[{title:'Coach',description:'Travel'}]}]}),{groups:[],count:0})
})
test('gallery is derived from unique verified place assets and never invents generic missing images',()=>{
 assert.deepEqual(attractionGallery({itinerary} as any),[{key:'borra-caves',label:'Borra Caves'},{key:'vizag',label:'View from Kailasagiri'}])
 assert.deepEqual(attractionGallery({itinerary:[{day:1,title:'Arrival',overnight:'Town',activities:['Return']}]}),[])
})
test('ordinary and solo details share the named-place section and gallery; public day-by-day removed',()=>{
 for(const name of ['PackageDetails','GroupDepartureDetails']){
  const source=readFileSync(new URL('./src/features/'+name+'.tsx',import.meta.url),'utf8')
  assert.ok(source.includes('<PlacesYouVisit tour={tour}/>,'.slice(0,-1)))
  assert.ok(source.includes('<PackageGallery tour={tour}'))
  assert.ok(!source.includes('<ItineraryJourney '))
 }
})

test('multiple verified views of one named place do not inflate distinct attraction count or duplicate gallery assets',()=>{
 const tour={itinerary:[{day:1,title:'Valley',overnight:'Araku',activities:[],places:[{title:'Araku viewpoint',description:'Valley visit',destination:'Araku',image_key:'araku-panorama',image_label:'Araku valley',gallery_photos:[{image_key:'araku-aerial',image_label:'Araku valley aerial view'},{image_key:'araku-panorama',image_label:'Duplicate'},{image_key:'wrong/path',image_label:'Invalid'}]}]}]}
 assert.equal(placesVisited(tour).count,1)
 assert.deepEqual(attractionGallery(tour),[{key:'araku-panorama',label:'Araku valley'},{key:'araku-aerial',label:'Araku valley aerial view'}])
})