import test from 'node:test'
import assert from 'node:assert/strict'
import {fitMap,groupedMapMarkers,landAttribution,mapLandPaths,projectMap,routeLocations,routeMapItems,routeSegments,MAP_WIDTH,MAP_HEIGHT} from './src/features/routeMapModel'
import evidence from './packageRouteMapFixtures.json'
test('published route places have verified approximate coordinates and ordered repeated stops',()=>{
 assert.equal(Object.keys(routeLocations).length,22)
 for(const [place,point] of Object.entries(routeLocations)){
  assert.ok(point.lat>=7.5&&point.lat<=19.5,place)
  assert.ok(point.lon>=72.5&&point.lon<=84.5,place)
  assert.match(point.source,/^https:\/\/(www\.wikidata\.org|commons\.wikimedia\.org)\//)
 }
 for(const item of evidence){
  const tour={route_stops:item.route,pickup:item.route[0],place:item.route[0],itinerary:item.itinerary,region:'Kerala' as const}
  const {stops,sights}=routeMapItems(tour)
  assert.deepEqual(stops.map(s=>s.name),item.route,item.slug)
  assert.ok(stops.every(s=>s.point),item.slug)
  const frame=fitMap([...stops,...sights])
  for(const marker of [...stops,...sights]){
   if(!marker.point)continue
   const [x,y]=projectMap(marker.point.lon,marker.point.lat,frame)
   assert.ok(x>=0&&x<=MAP_WIDTH&&y>=0&&y<=MAP_HEIGHT,item.slug+':'+marker.name)
  }
 }
})
test('unknown coordinates remain visible in the ordered list but no fabricated connector crosses them',()=>{
 const {stops}=routeMapItems({route_stops:['Hyderabad','Unverified destination','Warangal','Hyderabad'],pickup:'Hyderabad',place:'Warangal',region:'Telangana'})
 assert.equal(stops[1].point,undefined)
 assert.deepEqual(stops[1].days,[])
 assert.equal(routeSegments(stops).length,1)
 assert.equal(groupedMapMarkers(stops).length,2)
 assert.deepEqual(groupedMapMarkers(stops)[0].map(s=>s.index),[0,3])
})
test('a sight and its actual days are shown only from explicit itinerary names, not generic activity',()=>{
 const {sights}=routeMapItems({route_stops:['Madurai','Kodaikanal'],pickup:'Madurai',place:'Kodaikanal',region:'Tamil Nadu',itinerary:[{day:1,title:'Arrival',overnight:'Madurai',activities:['Hotel check in']},{day:2,title:'Explore',overnight:'Kodaikanal',activities:['Coaker’s Walk and Kodaikanal Lake','Optional local market']}]})
 assert.deepEqual(sights.map(s=>[s.name,s.days]),[["Coaker's Walk",[2]],['Kodaikanal Lake',[2]]])
})
test('land geometry attribution and projection yield finite closed paths',()=>{
 assert.match(landAttribution.sha256,/^[a-f0-9]{64}$/)
 const paths=mapLandPaths({lon:78,lat:13,scale:100})
 assert.equal(paths.length,6)
 assert.ok(paths.every(path=>path.startsWith('M')&&path.endsWith(' Z')&&!/NaN|Infinity/.test(path)))
})
