import type {Tour} from '../../../../contracts/catalog'
import land from './routeMapLand.json'
import water from './routeMapWater.json'
import states from './routeMapStates.json'

interface GeoPoint {lat:number;lon:number;source:string;aliases?:readonly string[];area?:boolean}
const wiki=(id:string)=>'https://www.wikidata.org/wiki/'+id
const commons=(name:string)=>'https://commons.wikimedia.org/wiki/'+name
const p=(lat:number,lon:number,source:string,aliases?:readonly string[],area=false):GeoPoint=>({lat,lon,source,aliases,area})
export const routeLocations:Readonly<Record<string,GeoPoint>>={
 'Alappuzha':p(9.4981,76.3388,wiki('Q585026')),
 'Kochi':p(9.9667,76.2833,wiki('Q1800')),
 'Visakhapatnam':p(17.6939,83.2922,wiki('Q200016'),['Vizag']),
 'Araku Valley':p(18.323,82.88,wiki('Q11052898'),['Araku'],true),
 'Hyderabad':p(17.3617,78.4747,wiki('Q1361')),
 'Mangaluru':p(12.8717,74.8425,wiki('Q127041'),['Mangalore']),
 'Gokarna':p(14.55,74.3167,commons('Category:Gokarna')),
 'Murudeshwar':p(14.0939,74.4906,commons('Category:Murudeshwar')),
 'Udupi':p(13.3322,74.7461,commons('Category:Udupi')),
 'Bengaluru':p(12.9791,77.5913,wiki('Q61118499'),['Bangalore']),
 'Mysuru':p(12.3086,76.6531,wiki('Q10086'),['Mysore']),
 'Madikeri':p(12.4167,75.7333,commons('Category:Madikeri')),
 'Bylakuppe':p(12.4292,76.1083,wiki('Q1018533')),
 'Warangal':p(17.9756,79.6011,commons('Category:Warangal')),
 'Hanamkonda':p(18.00725,79.55148,commons('Category:Hanamakonda')),
 'Borra Caves':p(18.281111,83.039444,wiki('Q4946548'),undefined,true),
 'Munnar':p(10.0892,77.0597,wiki('Q1025124')),
 'Thekkady':p(9.5331,77.2,wiki('Q3532776'),undefined,true),
 'Madurai':p(9.91966,78.11939,commons('Category:Madurai')),
 'Kodaikanal':p(10.2333,77.4833,commons('Category:Kodaikanal')),
 'Rameswaram':p(9.28,79.3,commons('Category:Rameswaram')),
 'Dhanushkodi':p(9.1778,79.4167,commons('Category:Dhanushkodi'),undefined,true),
}
export const sightseeingLocations:Readonly<Record<string,GeoPoint>>={
 'Charminar':p(17.36161,78.47466,commons('Category:Charminar')),
 'Chowmahalla Palace':p(17.357725,78.471706,commons('Category:Chowmahalla_Palace')),
 'Kudle Beach':p(14.525597,74.314981,commons('File:A_view_of_Kudle_Beach,_Gokarna.jpg'),undefined,true),
 'Om Beach':p(14.518786,74.323885,commons('File:Om_Beach,_Gokarna,_Karnataka_2023-01-07-1.jpg'),undefined,true),
 'Udupi Sri Krishna Temple':p(13.3322,74.7461,wiki('Q2044395'),['Sri Krishna Temple']),
 'Malpe waterfront':p(13.362389,74.6981,commons('File:Malpe-beach.jpg'),['Malpe'],true),
 'Mysore Palace':p(12.303889,76.654444,commons('Category:Mysore_Palace')),
 "Raja's Seat":p(12.414228,75.736853,commons('Category:Raja%27s_Seat')),
 'Abbey Falls':p(12.4581,75.7166,commons('Category:Abbey_Falls')),
 'Namdroling Monastery':p(12.4305,75.967369,commons('Category:Namdroling_Monastery')),
 'Warangal Fort':p(17.957222,79.614444,commons('File:Warangal_Fort_Aerial_view_01.jpg')),
 'Kailasagiri':p(17.748992,83.342236,commons('Category:Kailasagiri')),
 'Mattupetty Dam':p(10.106389,77.123889,commons('Category:Mattupetty_Dam')),
 'Kumily':p(9.616667,77.15,commons('Category:Kumily')),
 'Periyar Lake':p(9.556740,77.191486,commons('File:Thekkady_Waters.jpg'),undefined,true),
 'Meenakshi Amman Temple':p(9.919722,78.119444,wiki('Q1424358'),['Meenakshi Temple']),
 "Coaker's Walk":p(10.22972,77.49361,commons('Category:Coaker%27s_Walk')),
 'Kodaikanal Lake':p(10.23444,77.4861,commons('Category:Kodaikanal_Lake')),
 'Pillar Rocks':p(10.209889,77.465194,commons('Category:Pillar_Rocks,_Kodaikanal'),undefined,true),
 'Bryant Park':p(10.229,77.492533,commons('File:Top_view_of_Bryant_Park,_Kodaikanal.jpg'),undefined,true),
 'Ramanathaswamy Temple':p(9.288106,79.317281,commons('Category:Ramanathaswamy_Temple')),
 'Abdul Kalam Memorial':p(9.288133,79.270911,commons('Category:Memorial_of_A._P._J._Abdul_Kalam')),
}
type RouteTour=Pick<Tour,'route_stops'|'pickup'|'place'|'itinerary'|'end_city'|'region'>
export interface MapItem {id:string;name:string;kind:'stop'|'sight';index?:number;point?:GeoPoint;days:number[]}
const normalize=(s:string)=>s.toLowerCase().replace(/[\u2018\u2019]/g,"'").replace(/\s+/g,' ').trim()
function mentions(text:string,name:string){
 const hay=normalize(text), needle=normalize(name)
 const idx=hay.indexOf(needle)
 return idx>=0&&(!idx||!/[a-z0-9]/.test(hay[idx-1]))&&(!hay[idx+needle.length]||!/[a-z0-9]/.test(hay[idx+needle.length]))
}
function dayText(tour:RouteTour){return (tour.itinerary??[]).map(d=>({day:d.day,text:[d.title,d.overnight,...d.activities,...(d.sights??[]).flatMap(s=>[s.title,s.description])].join(' | ')}))}
function matches(days:ReturnType<typeof dayText>,name:string,point?:GeoPoint){return days.filter(d=>[name,...(point?.aliases??[])].some(n=>mentions(d.text,n))).map(d=>d.day)}
export function routeMapItems(tour:RouteTour){
 const day=dayText(tour)
 const route=tour.route_stops?.length?tour.route_stops:[tour.pickup,tour.place,tour.end_city].filter((x,i,a):x is string=>!!x&&a.indexOf(x)===i)
 const stops:MapItem[]=route.map((name,index)=>{const point=Object.entries(routeLocations).find(([key,geo])=>[key,...(geo.aliases??[])].some(n=>normalize(n)===normalize(name)))?.[1];return {id:'stop-'+index,name,index,kind:'stop',point,days:matches(day,name,point)}})
 const sights:MapItem[]=Object.entries(sightseeingLocations).flatMap(([name,point],i)=>{
  const found=matches(day,name,point)
  // Disambiguate Bryant Park and Malpe rather than mapping a similarly named future package elsewhere.
  if(!found.length || (name==='Bryant Park'&&!stops.some(s=>s.name==='Kodaikanal')) || (name==='Malpe waterfront'&&!stops.some(s=>s.name==='Udupi')))return []
  return [{id:'sight-'+i,name,kind:'sight',point,days:found}]
 })
 return {stops,sights}
}
export const MAP_WIDTH=640,MAP_HEIGHT=390
export interface MapViewport {width:number;height:number}
export const DEFAULT_MAP_VIEWPORT:MapViewport={width:MAP_WIDTH,height:MAP_HEIGHT}
/** Responsive logical viewport preserves geographic proportions without cropping. */
export function mapViewport(width:number,height:number):MapViewport{
 return width>0&&height>0?{width:MAP_WIDTH,height:Math.max(100,Math.min(920,MAP_WIDTH*height/width))}:DEFAULT_MAP_VIEWPORT
}
const COS=Math.cos(13.5*Math.PI/180)
export interface MapFrame {lon:number;lat:number;scale:number}
export const MIN_MAP_SCALE=MAP_WIDTH/(12*COS)
export function minMapScale(viewport:MapViewport=DEFAULT_MAP_VIEWPORT){return Math.max(viewport.width/(12*COS),viewport.height/12)}
export function clampMap(frame:MapFrame,viewport:MapViewport=DEFAULT_MAP_VIEWPORT):MapFrame{
 const scale=Math.min(1600,Math.max(minMapScale(viewport),frame.scale))
 const hLon=viewport.width/(2*scale*COS),hLat=viewport.height/(2*scale)
 return {scale,lon:Math.max(72.5+hLon,Math.min(84.5-hLon,frame.lon)),lat:Math.max(7.5+hLat,Math.min(19.5-hLat,frame.lat))}
}
export function fitMap(items:MapItem[],viewport:MapViewport=DEFAULT_MAP_VIEWPORT):MapFrame{
 const points=items.flatMap(item=>item.point?[item.point]:[])
 if(!points.length)return clampMap({lon:78.5,lat:13.5,scale:minMapScale(viewport)},viewport)
 const lons=points.map(a=>a.lon),lats=points.map(a=>a.lat)
 const left=Math.min(...lons),right=Math.max(...lons),bottom=Math.min(...lats),top=Math.max(...lats)
 return clampMap({lon:(left+right)/2,lat:(bottom+top)/2,scale:Math.min((viewport.width-Math.min(110,viewport.width*.27))/(Math.max(.7,right-left)*COS),(viewport.height-Math.min(100,viewport.height*.26))/Math.max(.7,top-bottom))},viewport)
}
export function projectMap(lon:number,lat:number,frame:MapFrame,viewport:MapViewport=DEFAULT_MAP_VIEWPORT){return [(lon-frame.lon)*COS*frame.scale+viewport.width/2,(frame.lat-lat)*frame.scale+viewport.height/2] as const}
export function mapLandPaths(frame:MapFrame,viewport:MapViewport=DEFAULT_MAP_VIEWPORT){
 return land.polygons.map(poly=>poly.map(ring=>ring.map(([lon,lat],i)=>{const [x,y]=projectMap(lon,lat,frame,viewport);return (i?'L':'M')+x.toFixed(1)+','+y.toFixed(1)}).join(' ')+' Z').join(' '))
}
export function panMapFrame(frame:MapFrame,dx:number,dy:number,viewport:MapViewport=DEFAULT_MAP_VIEWPORT):MapFrame{
 return clampMap({...frame,lon:frame.lon-dx/(COS*frame.scale),lat:frame.lat+dy/frame.scale},viewport)
}
export function zoomMapFrame(frame:MapFrame,factor:number,anchorX?:number,anchorY?:number,viewport:MapViewport=DEFAULT_MAP_VIEWPORT):MapFrame{
 const scale=Math.min(1600,Math.max(minMapScale(viewport),frame.scale*factor))
 const lon=frame.lon+((anchorX??viewport.width/2)-viewport.width/2)/COS*(1/frame.scale-1/scale)
 const lat=frame.lat-((anchorY??viewport.height/2)-viewport.height/2)*(1/frame.scale-1/scale)
 return clampMap({lon,lat,scale},viewport)
}
export function indexedRouteSegments(stops:MapItem[]){
 return stops.slice(1).flatMap((end,i)=>stops[i].point&&end.point?[{fromIndex:i,toIndex:i+1,from:stops[i].point!,to:end.point!}]:[])
}
export function approximateMapScale(frame:MapFrame){
 const kmPerPixel=111.2*Math.cos(frame.lat*Math.PI/180)/(COS*frame.scale)
 const maxKm=kmPerPixel*88
 const unit=10**Math.floor(Math.log10(maxKm))
 const km=[5,2,1].map(n=>n*unit).find(n=>n<=maxKm)??unit
 return {km,pixels:km/kmPerPixel}
}
export function mapWaterPaths(frame:MapFrame,viewport:MapViewport=DEFAULT_MAP_VIEWPORT){
 const path=(points:number[][])=>points.map(([lon,lat],i)=>{const [x,y]=projectMap(lon,lat,frame,viewport);return (i?'L':'M')+x.toFixed(1)+','+y.toFixed(1)}).join(' ')
 return {rivers:water.rivers.map(r=>({name:r.name,path:path(r.points),label:projectMap(...(r.points[Math.floor(r.points.length/2)] as [number,number]),frame,viewport)})),lakes:water.lakes.map((l:{name:string;rings:number[][][]})=>({name:l.name,path:l.rings.map(r=>path(r)+' Z').join(' ')}))}
}
export function routeSegments(stops:MapItem[]){
 return stops.slice(1).flatMap((end,i)=>stops[i].point&&end.point?[[stops[i].point!,end.point]]:[])
}
export function groupedMapMarkers(items:MapItem[]){
 const groups:MapItem[][]=[]
 for(const item of items){if(!item.point)continue;const group=groups.find(g=>g[0].point?.lon===item.point!.lon&&g[0].point?.lat===item.point!.lat);if(group)group.push(item);else groups.push([item])}
 return groups
}
export const landAttribution={source:land.source,license:land.license,sha256:land.sha256,waterSources:water.sources}

/** Generalized internal state boundaries, not operational or legal survey lines. */
export const stateAttribution={source:states.source,license:states.license,sha256:states.sha256}
export const stateLabelLocations=[
 {name:'Maharashtra',lon:75.7,lat:18.8},{name:'Goa',lon:74.1,lat:15.3},
 {name:'Karnataka',lon:76.2,lat:14.8},{name:'Kerala',lon:76.4,lat:10.6},
 {name:'Tamil Nadu',lon:78.5,lat:10.9},{name:'Telangana',lon:79.1,lat:17.9},
 {name:'Andhra Pradesh',lon:80.3,lat:15.6},{name:'Odisha',lon:83.9,lat:19.2},
 {name:'Chhattisgarh',lon:81.5,lat:19.1},
] as const
const locationStates:Record<string,string>={
 'Alappuzha':'Kerala','Kochi':'Kerala','Munnar':'Kerala','Thekkady':'Kerala',
 'Visakhapatnam':'Andhra Pradesh','Araku Valley':'Andhra Pradesh','Borra Caves':'Andhra Pradesh',
 'Hyderabad':'Telangana','Warangal':'Telangana','Hanamkonda':'Telangana',
 'Mangaluru':'Karnataka','Gokarna':'Karnataka','Murudeshwar':'Karnataka','Udupi':'Karnataka',
 'Bengaluru':'Karnataka','Mysuru':'Karnataka','Madikeri':'Karnataka','Bylakuppe':'Karnataka',
 'Madurai':'Tamil Nadu','Kodaikanal':'Tamil Nadu','Rameswaram':'Tamil Nadu','Dhanushkodi':'Tamil Nadu',
}
export function routeStates(items:MapItem[]){
 const result=new Set<string>()
 for(const item of items){const found=Object.entries(routeLocations).find(([name,point])=>[name,...(point.aliases??[])].some(n=>normalize(n)===normalize(item.name))); if(found&&locationStates[found[0]])result.add(locationStates[found[0]])}
 return result
}
export function mapStatePaths(frame:MapFrame,activeStates:ReadonlySet<string>,viewport:MapViewport=DEFAULT_MAP_VIEWPORT){
 return states.lines.map(line=>({states:line.states,active:line.states.some(state=>activeStates.has(state)),path:line.points.map(([lon,lat],i)=>{const [x,y]=projectMap(lon,lat,frame,viewport);return (i?'L':'M')+x.toFixed(1)+','+y.toFixed(1)}).join(' ')}))
}
/** Two-finger gesture preserves geographic position under the midpoint while allowing pan. */
export function pinchMapFrame(frame:MapFrame,ratio:number,fromX:number,fromY:number,toX:number,toY:number,viewport:MapViewport=DEFAULT_MAP_VIEWPORT){
 return panMapFrame(zoomMapFrame(frame,Math.max(.05,Math.min(20,ratio)),fromX,fromY,viewport),toX-fromX,toY-fromY,viewport)
}

/** Wheel activation is scoped to mouse/pen interaction with the canvas. */
export type MapWheelEvent='enter'|'press'|'leave'|'escape'|'blur'
export function mapWheelState(current:boolean,event:MapWheelEvent,pointerType='mouse'){
 if(event==='leave'||event==='escape'||event==='blur')return false
 return pointerType==='touch'?current:true
}
