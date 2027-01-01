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
 'Yadagirigutta':p(17.58639,78.94611,commons('Category:Yadagirigutta'),['Yadadri','Yadagiri Gutta']),
 'Bhuvanagiri':p(17.51,78.89,commons('Category:Bhongir'),['Bhongir','Bhongiri','Swarnagiri']),
 'Rushikonda':p(17.78252,83.38512,commons('Category:Rushikonda_Beach'),['Rushikonda Beach','Rishikonda','Rishikonda Beach'],true),
 'Bheemili':p(17.886385,83.447109,commons('Category:Bheemunipatnam'),['Bheemunipatnam','Bhimili','Bimlipatam'],true),
 'Borra Caves':p(18.281111,83.039444,wiki('Q4946548'),undefined,true),
 'Munnar':p(10.0892,77.0597,wiki('Q1025124')),
 'Thekkady':p(9.5331,77.2,wiki('Q3532776'),undefined,true),
 'Madurai':p(9.91966,78.11939,commons('Category:Madurai')),
 'Kodaikanal':p(10.2333,77.4833,commons('Category:Kodaikanal')),
 'Rameswaram':p(9.28,79.3,commons('Category:Rameswaram')),
 'Dhanushkodi':p(9.1778,79.4167,commons('Category:Dhanushkodi'),undefined,true),
 "Bhadrachalam":p(17.6669,80.88265,"https://en.wikipedia.org/wiki/Bhadrachalam",undefined,true),
 "Parnasala":p(17.932,80.896,"https://en.wikipedia.org/wiki/Parnasala",undefined,true),
 "Pochavaram":p(17.47214,81.40532,"https://mapcarta.com/N11426132462",undefined,true),
 "Papikondalu":p(17.438917,81.556717,"https://v1.wii.gov.in/images/images/documents/ganga_project/NRCD_Godavari_Report.pdf#page=91",["Papi Hills"],true),
 "Vijayawada":p(16.5144,80.6192,"https://en.wikipedia.org/wiki/Vijayawada",undefined,true),
 "Rajamahendravaram":p(17.00911556,81.7784,"https://en.wikipedia.org/wiki/Rajahmundry",["Rajahmundry"],true),
 "Annavaram":p(17.2833,82.3833,"https://en.wikipedia.org/wiki/Annavaram",undefined,true),
 "Yaganti":p(15.35083,78.13944,"https://en.wikipedia.org/wiki/Yaganti_temple",undefined,true),
 "Nandyal":p(15.48,78.48,"https://en.wikipedia.org/wiki/Nandyal",undefined,true),
 "Mahanandi":p(15.47056,78.62611,"https://en.wikipedia.org/wiki/Mahanandi",undefined,true),
 "Ahobilam":p(15.1333,78.7167,"https://en.wikipedia.org/wiki/Ahobilam",undefined,true),
 "Tirupati":p(13.6355,79.4236,"https://en.wikipedia.org/wiki/Tirupati",undefined,true),
 "Tirumala":p(13.680916,79.3506,"https://en.wikipedia.org/wiki/Tirumala",undefined,true),
 "Srikalahasti":p(13.76,79.7,"https://en.wikipedia.org/wiki/Srikalahasti",undefined,true),
 "Kanipakam":p(13.217096,79.100677,"https://en.wikipedia.org/wiki/Kanipakam",undefined,true),
 "Lepakshi":p(13.81,77.6,"https://en.wikipedia.org/wiki/Lepakshi",undefined,true),
 "Anantapur":p(14.68,77.599,"https://en.wikipedia.org/wiki/Anantapur",undefined,true),
 "Chennai":p(13.0825,80.275,"https://en.wikipedia.org/wiki/Chennai",undefined,true),
 "Kanchipuram":p(12.83200528,79.7036583,"https://en.wikipedia.org/wiki/Kanchipuram",undefined,true),
 "Vellore":p(12.9165,79.1325,"https://en.wikipedia.org/wiki/Vellore",undefined,true),
 "Tiruvannamalai":p(12.22725306,79.07060056,"https://en.wikipedia.org/wiki/Tiruvannamalai",undefined,true),
 "Palani":p(10.45,77.5161,"https://en.wikipedia.org/wiki/Palani",undefined,true),
 "Kanyakumari":p(8.0883,77.5385,"https://en.wikipedia.org/wiki/Kanyakumari",undefined,true),
 "Coimbatore":p(11.00083,76.96333,"https://en.wikipedia.org/wiki/Coimbatore",undefined,true),
 "Ooty":p(11.410167,76.695111,"https://en.wikipedia.org/wiki/Ooty",["Udhagamandalam","Ootacamund"],true),
 "Coonoor":p(11.345,76.795,"https://en.wikipedia.org/wiki/Coonoor",undefined,true),
 "Varkala":p(8.7432986,76.6968401,"https://en.wikipedia.org/wiki/Varkala",undefined,true),
 "Kovalam":p(8.4004,76.9787,"https://en.wikipedia.org/wiki/Kovalam",undefined,true),
 "Thiruvananthapuram":p(8.488222,76.947556,"https://en.wikipedia.org/wiki/Thiruvananthapuram",["Trivandrum"],true),
 "Honnavar":p(14.28,74.4439,"https://en.wikipedia.org/wiki/Honnavar",undefined,true),
 "Kollur":p(13.86389,74.81389,"https://en.wikipedia.org/wiki/Kollur,_Udupi_district",undefined,true),
 "Dharmasthala":p(12.951,75.371,"https://en.wikipedia.org/wiki/Dharmasthala",undefined,true),
 "Kukke Subramanya":p(12.663808,75.615361,"https://en.wikipedia.org/wiki/Subramanya,_Karnataka",["Subramanya","Kukke Subrahmanya"],true),
 "Sringeri":p(13.42,75.25,"https://en.wikipedia.org/wiki/Sringeri",undefined,true),
 "Halebidu":p(13.2157,75.9914,"https://en.wikipedia.org/wiki/Halebidu",["Halebid"],true),
 "Chikmagaluru":p(13.325246,75.792399,"https://en.wikipedia.org/wiki/Chikmagalur",["Chikmagalur","Chikkamagaluru"],true),
 "Belur":p(13.1629,75.8571,"https://en.wikipedia.org/wiki/Belur,_Karnataka",undefined,true),
 "Srirangapatna":p(12.414,76.704,"https://en.wikipedia.org/wiki/Srirangapatna",undefined,true),
 "Nandi Hills":p(13.38626,77.70093,"https://en.wikipedia.org/wiki/Nandi_Hills,_India",undefined,true),
 "Hosapete":p(15.2689,76.3909,"https://en.wikipedia.org/wiki/Hospet",["Hospet"],true),
 "Hampi":p(15.33444,76.46222,"https://en.wikipedia.org/wiki/Hampi",undefined,true),
}
export const sightseeingLocations:Readonly<Record<string,GeoPoint>>={
 'Charminar':p(17.36161,78.47466,commons('Category:Charminar')),
 'Chowmahalla Palace':p(17.357725,78.471706,commons('Category:Chowmahalla_Palace'),['Chowmahalla Palace precinct']),
 'Laad Bazaar':p(17.361922,78.472842,commons('Category:Laad_Bazar'),['Laad Bazar'],true),
 'Mecca Masjid':p(17.3606,78.4733,'https://en.wikipedia.org/wiki/Makkah_Masjid,_Hyderabad',['Makkah Masjid']),
 'Salar Jung Museum':p(17.37139,78.48028,commons('Institution:Salar_Jung_Museum')),
 'Golconda Fort':p(17.38306,78.40111,'https://en.wikipedia.org/wiki/Golconda',['Golkonda Fort']),
 'Birla Mandir':p(17.4061875,78.4690625,'https://en.wikipedia.org/wiki/Birla_Mandir,_Hyderabad',['Birla Mandir Hyderabad']),
 'Hussain Sagar / Tank Bund':p(17.42477,78.47332,'https://en.wikipedia.org/wiki/Hussain_Sagar',['Hussain Sagar','Tank Bund','Tank Bund waterfront'],true),
 'Yadadri Sri Lakshmi Narasimha Temple':p(17.5892,78.9446,'https://en.wikipedia.org/wiki/Sri_Lakshmi_Narasimha_Swamy_Temple,_Yadagirigutta',['Yadadri Temple']),
 'Swarnagiri Sree Venkateswara Temple':p(17.4938,78.8510,'https://loqah.com/stamps/telangana/swarnagiri-venkateswara-temple/',['Swarnagiri Temple']),
 'Thousand Pillar Temple':p(18.0037556,79.5747,wiki('Q7797068'),['Rudreshwara Swamy Temple']),
 'Bhadrakali Temple':p(17.996944,79.579722,commons('Category:Warangal_Bhadrakali_Temple'),['Warangal Bhadrakali Temple']),
 'RK Beach':p(17.713896,83.322792,commons('File:Vizag_Sea_Beach_Coconut_trees2.jpg'),['Ramakrishna Mission Beach'],true),
 'Ananthagiri coffee area':p(18.195766,82.996847,'https://en.wikipedia.org/wiki/Ananthagiri,_Alluri_Sitharama_Raju_district',['Ananthagiri Hills'],true),
 'Padmapuram Gardens':p(18.33704,82.878844,'https://gdcpaderu.ac.in/userfiles/botanical%20tour%202022-2023_0001.pdf#page=5'),
 'Araku Tribal Museum':p(18.323196,82.877771,commons('File:Araku_Valley_Tribal_Museum.jpg')),
 'Galikonda viewpoint':p(18.280402,82.990514,commons('File:Araku_Valley_from_Galikonda_View_Point,_Panoramic.jpg'),['Galikonda View Point'],true),
 'Kudle Beach':p(14.525597,74.314981,commons('File:A_view_of_Kudle_Beach,_Gokarna.jpg'),undefined,true),
 'Om Beach':p(14.518786,74.323885,commons('File:Om_Beach,_Gokarna,_Karnataka_2023-01-07-1.jpg'),undefined,true),
 'Udupi Sri Krishna Temple':p(13.3322,74.7461,wiki('Q2044395'),['Sri Krishna Temple']),
 'Malpe waterfront':p(13.362389,74.6981,commons('File:Malpe-beach.jpg'),['Malpe'],true),
 'Mysore Palace':p(12.303889,76.654444,commons('Category:Mysore_Palace'),['Mysuru Palace']),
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
const destinationAreaLocations:Readonly<Record<string,{region:string;point:GeoPoint}>>={
 "Nampally":{region:"Telangana",point:p(17.3924,78.47015,"https://mapcarta.com/N11738179188",undefined,true)},
 "Ghansi Bazaar":{region:"Telangana",point:p(17.3671938,78.4712787,"https://housing.com/pin-code/ghansi-bazaar-hyderabad-pin-code-500002",undefined,true)},
 "Lakdikapul":{region:"Telangana",point:p(17.40278,78.46694,"https://en.wikipedia.org/wiki/Lakdikapul",undefined,true)},
 "Hyderabad Old City":{region:"Telangana",point:p(17.36161,78.47466,"https://commons.wikimedia.org/wiki/Category:Charminar",undefined,true)},
 "Hussain Sagar":{region:"Telangana",point:p(17.42477,78.47332,"https://en.wikipedia.org/wiki/Hussain_Sagar",undefined,true)},
 "Pamban":{region:"Tamil Nadu",point:p(9.283,79.2,"https://en.wikipedia.org/wiki/Pamban",undefined,true)},
 "Cheeyappara":{region:"Kerala",point:p(10.05403,76.82967,"https://en.wikipedia.org/wiki/Cheeyappara_Waterfalls",undefined,true)},
 "Mattupetty":{region:"Kerala",point:p(10.106389,77.123889,"https://commons.wikimedia.org/wiki/Category:Mattupetty_Dam",undefined,true)},
 "Kuttanad":{region:"Kerala",point:p(9.425,76.46389,"https://en.wikipedia.org/wiki/Kuttanad",undefined,true)},
 "Kumily":{region:"Kerala",point:p(9.616667,77.15,"https://commons.wikimedia.org/wiki/Category:Kumily",undefined,true)},
 "Coorg":{region:"Karnataka",point:p(12.4208,75.7397,"https://en.wikipedia.org/wiki/Kodagu_district",undefined,true)},
 "Malpe":{region:"Karnataka",point:p(13.3795,74.673,"https://en.wikipedia.org/wiki/Malpe",undefined,true)},
 "Undavalli":{region:"Andhra Pradesh",point:p(16.4957,80.58,"https://en.wikipedia.org/wiki/Undavalli",undefined,true)},
 "Dowleswaram":{region:"Andhra Pradesh",point:p(16.955567,81.793124,"https://en.wikipedia.org/wiki/Dowleswaram",undefined,true)},
 "Simhachalam":{region:"Andhra Pradesh",point:p(17.7664,83.2505,"https://en.wikipedia.org/wiki/Varaha_Lakshmi_Narasimha_temple,_Simhachalam",undefined,true)},
 "Ananthagiri":{region:"Andhra Pradesh",point:p(18.195766,82.996847,"https://en.wikipedia.org/wiki/Ananthagiri,_Alluri_Sitharama_Raju_district",undefined,true)},
 "Galikonda":{region:"Andhra Pradesh",point:p(18.280402,82.990514,"https://commons.wikimedia.org/wiki/File:Araku_Valley_from_Galikonda_View_Point,_Panoramic.jpg",undefined,true)},
}
type RouteTour=Pick<Tour,'route_stops'|'pickup'|'place'|'itinerary'|'end_city'|'region'>
export interface MapItem {id:string;name:string;kind:'stop'|'sight';index?:number;point?:GeoPoint;areaLabel?:string;days:number[]}
const normalize=(s:string)=>s.toLowerCase().replace(/[\u2018\u2019]/g,"'").replace(/\s+/g,' ').trim()
function mentions(text:string,name:string){
 const hay=normalize(text), needle=normalize(name)
 const idx=hay.indexOf(needle)
 return idx>=0&&(!idx||!/[a-z0-9]/.test(hay[idx-1]))&&(!hay[idx+needle.length]||!/[a-z0-9]/.test(hay[idx+needle.length]))
}
function dayText(tour:RouteTour){return (tour.itinerary??[]).map(d=>({day:d.day,text:[d.title,d.overnight,...d.activities,...(d.sights??[]).flatMap(s=>[s.title,s.description]),...(d.places??[]).flatMap(s=>[s.title,s.description])].join(' | ')}))}
const visitRegions:Record<string,Tour['region']>={
 'Charminar':'Telangana','Chowmahalla Palace':'Telangana','Laad Bazaar':'Telangana','Mecca Masjid':'Telangana','Salar Jung Museum':'Telangana','Golconda Fort':'Telangana','Birla Mandir':'Telangana','Hussain Sagar / Tank Bund':'Telangana','Yadadri Sri Lakshmi Narasimha Temple':'Telangana','Swarnagiri Sree Venkateswara Temple':'Telangana','Thousand Pillar Temple':'Telangana','Bhadrakali Temple':'Telangana','Warangal Fort':'Telangana',
 'RK Beach':'Andhra Pradesh','Kailasagiri':'Andhra Pradesh','Ananthagiri coffee area':'Andhra Pradesh','Padmapuram Gardens':'Andhra Pradesh','Araku Tribal Museum':'Andhra Pradesh','Galikonda viewpoint':'Andhra Pradesh',
}
export function findVisitPoint(name:string,region:Tour['region'],allowedRegions:ReadonlySet<string>=new Set([region])):GeoPoint|undefined{
 const key=normalize(name)
 const sight=Object.entries(sightseeingLocations).find(([label,point])=>[label,...(point.aliases??[])].some(n=>normalize(n)===key))
 if(sight)return !visitRegions[sight[0]]||allowedRegions.has(visitRegions[sight[0]])?sight[1]:undefined
 const route=Object.entries(routeLocations).find(([label,point])=>[label,...(point.aliases??[])].some(n=>normalize(n)===key))
 return route&&allowedRegions.has(locationStates[route[0]])?route[1]:undefined
}
function findDestinationArea(name:string,allowed:ReadonlySet<string>):GeoPoint|undefined{
 const key=normalize(name),route=Object.entries(routeLocations).find(([label,point])=>[label,...(point.aliases??[])].some(n=>normalize(n)===key));
 if(route&&allowed.has(locationStates[route[0]]))return {...route[1],area:true};
 const area=Object.entries(destinationAreaLocations).find(([label])=>normalize(label)===key)?.[1];return area&&allowed.has(area.region)?area.point:undefined
}
function matches(days:ReturnType<typeof dayText>,name:string,point?:GeoPoint){return days.filter(d=>[name,...(point?.aliases??[])].some(n=>mentions(d.text,n))).map(d=>d.day)}
export function routeMapItems(tour:RouteTour){
 const day=dayText(tour)
 const route=tour.route_stops?.length?tour.route_stops:[tour.pickup,tour.place,tour.end_city].filter((x,i,a):x is string=>!!x&&a.indexOf(x)===i)
 const stops:MapItem[]=route.map((name,index)=>{const point=Object.entries(routeLocations).find(([key,geo])=>[key,...(geo.aliases??[])].some(n=>normalize(n)===normalize(name)))?.[1];return {id:'stop-'+index,name,index,kind:'stop',point,days:matches(day,name,point)}})
 const explicit=(tour.itinerary??[]).some(day=>Array.isArray(day.places))
 if(explicit){
  // Published attraction sequence is authoritative. Never infer new visits from logistical text.
  const sightings=new Map<string,MapItem>()
  const allowed=new Set([...routeStates(stops),tour.region])
  for(const day of tour.itinerary??[])for(const place of day.places??[]){
   const name=place.title.trim(),key=normalize(name);if(!key)continue
   const existing=sightings.get(key);if(existing){if(!existing.days.includes(day.day))existing.days.push(day.day);continue}
   const precise=findVisitPoint(name,tour.region,allowed)
   const fallback=!precise&&place.destination?findDestinationArea(place.destination,allowed):undefined
   sightings.set(key,{id:'visit-'+sightings.size,name,kind:'sight',point:precise??fallback,...(fallback?{areaLabel:place.destination}:{}),days:[day.day]})
  }
  return {stops,sights:[...sightings.values()]}
 }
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
export const MIN_MAP_SCALE=Math.min(MAP_WIDTH/(12*COS),MAP_HEIGHT/12)*.9
export function minMapScale(viewport:MapViewport=DEFAULT_MAP_VIEWPORT){return Math.min(viewport.width/(12*COS),viewport.height/12)*.9}
export function clampMap(frame:MapFrame,viewport:MapViewport=DEFAULT_MAP_VIEWPORT):MapFrame{
 const scale=Math.min(1600,Math.max(minMapScale(viewport),frame.scale))
 const hLon=viewport.width/(2*scale*COS),hLat=viewport.height/(2*scale)
 return {scale,lon:hLon>=6?78.5:Math.max(72.5+hLon,Math.min(84.5-hLon,frame.lon)),lat:hLat>=6?13.5:Math.max(7.5+hLat,Math.min(19.5-hLat,frame.lat))}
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
 "Bhadrachalam":"Telangana",
 "Parnasala":"Telangana",
 "Pochavaram":"Andhra Pradesh",
 "Papikondalu":"Andhra Pradesh",
 "Vijayawada":"Andhra Pradesh",
 "Rajamahendravaram":"Andhra Pradesh",
 "Annavaram":"Andhra Pradesh",
 "Yaganti":"Andhra Pradesh",
 "Nandyal":"Andhra Pradesh",
 "Mahanandi":"Andhra Pradesh",
 "Ahobilam":"Andhra Pradesh",
 "Tirupati":"Andhra Pradesh",
 "Tirumala":"Andhra Pradesh",
 "Srikalahasti":"Andhra Pradesh",
 "Kanipakam":"Andhra Pradesh",
 "Lepakshi":"Andhra Pradesh",
 "Anantapur":"Andhra Pradesh",
 "Chennai":"Tamil Nadu",
 "Kanchipuram":"Tamil Nadu",
 "Vellore":"Tamil Nadu",
 "Tiruvannamalai":"Tamil Nadu",
 "Palani":"Tamil Nadu",
 "Kanyakumari":"Tamil Nadu",
 "Coimbatore":"Tamil Nadu",
 "Ooty":"Tamil Nadu",
 "Coonoor":"Tamil Nadu",
 "Varkala":"Kerala",
 "Kovalam":"Kerala",
 "Thiruvananthapuram":"Kerala",
 "Honnavar":"Karnataka",
 "Kollur":"Karnataka",
 "Dharmasthala":"Karnataka",
 "Kukke Subramanya":"Karnataka",
 "Sringeri":"Karnataka",
 "Halebidu":"Karnataka",
 "Chikmagaluru":"Karnataka",
 "Belur":"Karnataka",
 "Srirangapatna":"Karnataka",
 "Nandi Hills":"Karnataka",
 "Hosapete":"Karnataka",
 "Hampi":"Karnataka",
 'Yadagirigutta':'Telangana','Bhuvanagiri':'Telangana','Rushikonda':'Andhra Pradesh','Bheemili':'Andhra Pradesh',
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
