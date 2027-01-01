import test from 'node:test'
import assert from 'node:assert/strict'
import {approximateMapScale,clampMap,indexedRouteSegments,mapWaterPaths,panMapFrame,zoomMapFrame,fitMap,groupedMapMarkers,landAttribution,mapLandPaths,projectMap,routeLocations,routeMapItems,routeSegments,MAP_WIDTH,MAP_HEIGHT} from './src/features/routeMapModel'
import evidence from './packageRouteMapFixtures.json'
import land from './src/features/routeMapLand.json'
import water from './src/features/routeMapWater.json'
import states from './src/features/routeMapStates.json'
import {mapStatePaths,pinchMapFrame,routeStates,stateAttribution,MIN_MAP_SCALE} from './src/features/routeMapModel'
test('published route places have verified approximate coordinates and ordered repeated stops',()=>{
 assert.ok(Object.keys(routeLocations).length>=66)
 for(const [place,point] of Object.entries(routeLocations)){
  assert.ok(point.lat>=7.5&&point.lat<=19.5,place)
  assert.ok(point.lon>=72.5&&point.lon<=84.5,place)
  assert.match(point.source,/^https:\/\/(www\.wikidata\.org|commons\.wikimedia\.org|en\.wikipedia\.org|v1\.wii\.gov\.in|mapcarta\.com)\//)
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
test('unknown coordinates remain selectable but no fabricated connector crosses them',()=>{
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
 assert.equal(paths.length,23)
 assert.ok(paths.every(path=>path.startsWith('M')&&path.endsWith(' Z')&&!/NaN|Infinity/.test(path)))
})

test('focused zoom preserves geographic anchor while pan and scale stay within local map coverage',()=>{
 const frame={lon:78,lat:13,scale:180}
 const p=projectMap(78.5,13.3,frame)
 const zoomed=zoomMapFrame(frame,1.4,p[0],p[1])
 const after=projectMap(78.5,13.3,zoomed)
 assert.ok(Math.abs(p[0]-after[0])<1e-8&&Math.abs(p[1]-after[1])<1e-8)
 assert.deepEqual(panMapFrame(frame,0,0),clampMap(frame))
 const bounded=panMapFrame(frame,100000,100000)
 assert.deepEqual(bounded,clampMap(bounded))
 const scale=approximateMapScale(frame)
 assert.ok(scale.km>0&&scale.pixels>0&&scale.pixels<=88.001)
})
test('named Natural Earth rivers are finite physical path data; selected segment retains true route indices',()=>{
 const data=mapWaterPaths({lon:78,lat:14,scale:100})
 assert.equal(data.rivers.length,29)
 assert.equal(data.lakes.length,6)
 assert.ok(data.rivers.some(r=>r.name==='Cauvery'))
 assert.ok(data.rivers.every(r=>r.path.startsWith('M')&&!/NaN|Infinity/.test(r.path)))
 assert.ok(data.lakes.every(l=>l.path.startsWith('M')&&l.path.endsWith(' Z')&&!/NaN|Infinity/.test(l.path)))
 assert.equal(landAttribution.waterSources.length,2)
 const {stops}=routeMapItems({route_stops:['Hyderabad','Unknown','Warangal','Hyderabad'],pickup:'Hyderabad',place:'Warangal',region:'Telangana'})
 const segments=indexedRouteSegments(stops)
 assert.deepEqual(segments.map(s=>[s.fromIndex,s.toIndex]),[[2,3]])
})
test('10m authoritative clipped physical vectors preserve closed rings, bounds, source hashes and bounded payload',()=>{
 assert.match(land.source,/ne_10m_land\.geojson$/)
 assert.equal(land.sha256,'1ac90796408bc6ad6911d69448485d3c4dbf2190370080368a09976e1c9f7416')
 assert.equal(water.sources[0].sha256,'bb854a900ecbd3b408df46d5e16e3e0f974ba55993f9d8b5c26e855273c0905a')
 assert.equal(water.sources[1].sha256,'2d036f53dedec578001c5c30c2959ee7d4eebc1306900fa4367c49929ec8f2d9')
 const rings=[...land.polygons.flat(),...water.lakes.flatMap(l=>l.rings)]
 assert.ok(rings.every(r=>r.length>=4&&r[0][0]===r.at(-1)?.[0]&&r[0][1]===r.at(-1)?.[1]))
 const points=[...rings.flat(),...water.rivers.flatMap(r=>r.points)]
 assert.ok(points.every(([lon,lat])=>lon>=72.5&&lon<=84.5&&lat>=7.5&&lat<=19.5))
 assert.ok(JSON.stringify(land).length+JSON.stringify(water).length<=110*1024)
})

test('state boundaries are source-attributed India internal divisions clipped to regional bounds, including actual multi-state routes',()=>{
 assert.match(stateAttribution.source,/ne_10m_admin_1_states_provinces_lines\.geojson$/)
 assert.equal(stateAttribution.sha256,'1a1f30ccaaf4cc9c4bde34266f0b8cbb955d3a4cf254b756912255f2ec7c75b6')
 assert.match(stateAttribution.license,/naturalearthdata\.com/)
 assert.ok(states.lines.length>150)
 assert.ok(states.lines.every(l=>l.states.length===2&&l.states[0]!==l.states[1]&&l.points.length>=2&&l.points.every(([lon,lat])=>lon>=72.5&&lon<=84.5&&lat>=7.5&&lat<=19.5)))
 assert.ok(JSON.stringify(states).length<40*1024)
 const {stops}=routeMapItems({route_stops:['Kochi','Kodaikanal','Bangalore'],pickup:'Kochi',place:'Kodaikanal',region:'Kerala'})
 const relevant=routeStates(stops)
 assert.deepEqual([...relevant],['Kerala','Tamil Nadu','Karnataka'])
 const paths=mapStatePaths(fitMap(stops),relevant)
 assert.ok(paths.some(p=>p.active&&p.states.includes('Kerala')&&p.states.includes('Tamil Nadu')))
 assert.ok(paths.some(p=>!p.active))
 assert.ok(paths.every(p=>p.path.startsWith('M')&&!/NaN|Infinity/.test(p.path)))
})

test('pinch gesture zooms in and out around moving midpoint and remains bounded',()=>{
 const frame={lon:78,lat:13,scale:200}
 const start=projectMap(78.5,13.3,frame)
 const end=[start[0]+20,start[1]-15]
 const zoomed=pinchMapFrame(frame,1.7,start[0],start[1],end[0],end[1])
 const actual=projectMap(78.5,13.3,zoomed)
 assert.ok(Math.abs(actual[0]-end[0])<1e-8&&Math.abs(actual[1]-end[1])<1e-8)
 const reverse=pinchMapFrame(zoomed,1/1.7,end[0],end[1],start[0],start[1])
 assert.ok(Math.abs(reverse.lon-frame.lon)<1e-8&&Math.abs(reverse.lat-frame.lat)<1e-8&&Math.abs(reverse.scale-frame.scale)<1e-8)
 assert.equal(pinchMapFrame(frame,.01,320,195,320,195).scale,MIN_MAP_SCALE)
 assert.equal(pinchMapFrame(frame,50,320,195,320,195).scale,1600)
})

import {mapViewport,minMapScale,mapWheelState} from './src/features/routeMapModel'

test('compact wide and tall responsive viewports retain route visibility without geographic distortion',()=>{
 const {stops,sights}=routeMapItems({route_stops:['Mangaluru','Gokarna','Murudeshwar','Udupi','Mangaluru'],pickup:'Mangaluru',place:'Gokarna',region:'Karnataka'})
 for(const [width,height] of [[1200,340],[320,315],[780,160]]){
  const viewport=mapViewport(width,height),frame=fitMap([...stops,...sights],viewport)
  assert.ok(frame.scale>=minMapScale(viewport))
  for(const stop of stops){const [x,y]=projectMap(stop.point!.lon,stop.point!.lat,frame,viewport);assert.ok(x>=0&&x<=viewport.width&&y>=0&&y<=viewport.height,stop.name)}
  const point=projectMap(74.6,13.9,frame,viewport),zoomed=zoomMapFrame(frame,1.3,point[0],point[1],viewport),after=projectMap(74.6,13.9,zoomed,viewport)
  assert.ok(Math.abs(after[0]-point[0])<1e-8&&Math.abs(after[1]-point[1])<1e-8)
  assert.ok(mapLandPaths(frame,viewport).every(path=>!/NaN|Infinity/.test(path)))
 }
})
test('wheel activates at pointer entry or press, Escape/leave/blur release, no touch hover trapping',()=>{
 let active=mapWheelState(false,'enter','touch');assert.equal(active,false)
 active=mapWheelState(active,'enter','mouse');assert.equal(active,true)
 active=mapWheelState(active,'escape');assert.equal(active,false)
 active=mapWheelState(active,'press','mouse');assert.equal(active,true)
 active=mapWheelState(active,'leave');assert.equal(active,false)
 active=mapWheelState(active,'press','pen');assert.equal(active,true)
 active=mapWheelState(active,'blur');assert.equal(active,false)
})

import {readFileSync} from 'node:fs'
import {findVisitPoint} from './src/features/routeMapModel'
test('round 3 migration publishes exact local route and attraction sequence with source-backed coordinates',()=>{
 const sql=readFileSync(new URL('../../database/migrations/046_round3_itinerary_places.sql',import.meta.url),'utf8')
 const data=JSON.parse(sql.split('$data$')[1]) as {slug:string;route?:string[];days:{day:number;title:string;overnight:string;places:{title:string;description:string}[]}[]}[]
 const versions=[['old-city','Telangana'],['south-warangal-day','Telangana'],['south-vizag-araku','Andhra Pradesh']] as const
 for(const [slug,region] of versions){
  const item=data.find(row=>row.slug===slug);assert.ok(item?.route)
  const {stops,sights}=routeMapItems({route_stops:item.route,pickup:'Hyderabad',place:item.route[0],region,itinerary:item.days.map(day=>({...day,activities:[]}))})
  assert.deepEqual(stops.map(s=>s.name),item.route)
  assert.ok(stops.every(s=>s.point),slug)
  const exact=item.days.flatMap(day=>day.places.map(place=>[place.title,[day.day]]))
  assert.deepEqual(sights.map(s=>[s.name,s.days]),exact,slug)
  assert.ok(sights.every(s=>s.point&&s.point.source.startsWith('https://')),slug)
  assert.equal(indexedRouteSegments(stops).length,stops.length-1)
  for(const viewport of [mapViewport(1160,365),mapViewport(320,315)]){
   const frame=fitMap([...stops,...sights],viewport)
   for(const marker of [...stops,...sights]){
    const [x,y]=projectMap(marker.point!.lon,marker.point!.lat,frame,viewport)
    assert.ok(x>=0&&x<=viewport.width&&y>=0&&y<=viewport.height,slug+': '+marker.name)
   }
  }
  assert.deepEqual([...routeStates(stops)],[region])
  if(slug==='south-vizag-araku')assert.ok(!stops.some(stop=>stop.name==='Hyderabad'))
 }
})
test('structured visits preserve unmapped stops and order, do not infer unlisted attractions or wrong-state names',()=>{
 const {sights}=routeMapItems({route_stops:['Hyderabad'],pickup:'Hyderabad',place:'Hyderabad',region:'Telangana',itinerary:[{day:1,title:'Charminar transfer only',overnight:'Hyderabad',activities:['Charminar'],places:[{title:'Birla Mandir',description:'Temple'},{title:'Unverified cafe',description:'Food'}]},{day:2,title:'Repeat',overnight:'None',activities:['Chowmahalla Palace'],places:[{title:'Birla Mandir',description:'Temple'}]}]})
 assert.deepEqual(sights.map(s=>[s.name,s.days,Boolean(s.point)]),[['Birla Mandir',[1,2],true],['Unverified cafe',[1],false]])
 assert.equal(findVisitPoint('Birla Mandir','Andhra Pradesh'),undefined)
 assert.equal(findVisitPoint('Mecca Masjid','Telangana'),findVisitPoint('Makkah Masjid','Telangana'))
 assert.ok(findVisitPoint('Bhimili','Andhra Pradesh'))
 assert.ok(findVisitPoint('Bhongir','Telangana'))
})

test('all 13 researched catalogue routes retain true sequence and source-backed geography; unknown exact locations remain honest',()=>{
 const sql=readFileSync(new URL('../../database/migrations/048_round3_researched_catalogue.sql',import.meta.url),'utf8')
 const data=JSON.parse(sql.split('$proposals$')[1]) as {slug:string;region:import('../../contracts/catalog').Tour['region'];route:string[];days:{day:number;title:string;overnight:string;places:{title:string;description:string;destination:string}[]}[]}[]
 assert.equal(data.length,13)
 let visits=0, exact=0, area=0, unlocated=0
 for(const item of data){
  const {stops,sights}=routeMapItems({route_stops:item.route,pickup:item.route[0],place:item.route[0],region:item.region,itinerary:item.days.map(day=>({...day,activities:[]}))})
  assert.deepEqual(stops.map(s=>s.name),item.route,item.slug)
  assert.ok(stops.every(s=>s.point&&s.point.source.startsWith('https://')),item.slug+': '+stops.filter(s=>!s.point).map(s=>s.name))
  assert.equal(indexedRouteSegments(stops).length,stops.length-1,item.slug)
  if(item.slug==='bhadrachalam-papikondalu'||item.slug==='rayalaseema-sacred-shrines')assert.deepEqual([...routeStates(stops)],['Telangana','Andhra Pradesh'])
  if(item.region!=='Telangana'&&!item.route.includes('Hyderabad'))assert.ok(!stops.some(s=>s.name==='Hyderabad'))
  const expected=new Map<string,number[]>()
  for(const day of item.days)for(const place of day.places){const list=expected.get(place.title)??[];if(!list.includes(day.day))list.push(day.day);expected.set(place.title,list)}
  assert.deepEqual(sights.map(s=>[s.name,s.days]),[...expected],item.slug)
  visits+=sights.length
  for(const sight of sights){if(!sight.point){unlocated++;console.log(item.slug+': unmapped '+sight.name);continue}assert.ok(sight.point.source.startsWith('https://'));if(sight.areaLabel){assert.ok(sight.point.area);area++}else if(sight.point.area){area++}else exact++}
  for(const viewport of [mapViewport(1160,365),mapViewport(320,315)]){const frame=fitMap([...stops,...sights],viewport);for(const marker of [...stops,...sights]){if(!marker.point)continue;const [x,y]=projectMap(marker.point.lon,marker.point.lat,frame,viewport);assert.ok(x>=0&&x<=viewport.width&&y>=0&&y<=viewport.height,item.slug+': '+marker.name)}}
 }
 assert.ok(visits>=125&&exact>0&&area>0&&unlocated<10)
 console.log('Research catalogue map coverage: '+visits+' unique itinerary visits ('+exact+' exact, '+area+' approximate, '+unlocated+' unlocated)')
})
