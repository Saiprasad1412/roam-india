import type {TourTier} from '../../../../contracts/catalog.js'
export type TransferChoice='base'|'airport'|'other'|'mahabubnagar'|'guntur'|'hyderabad'|'visakhapatnam'
type Vehicle={label:string;count:number;capacity:number}
type Corridor={label:string;km:[number,number];source:string;distanceSource:string;estimate:(vehicle:Vehicle)=>{amount:number;range:[number,number]}|null}
const hyd='https://www.hyderabad.aero/to-and-from-airport'
const kochi='https://www.cial.aero/Our-Facilities/Transportation/Prepaid-Taxi'
const flat=(v:Vehicle,n:number|null)=>n===null?null:{amount:n*v.count,range:[n*v.count,n*v.count] as [number,number]}
const airports:Record<string,Corridor>={
 Hyderabad:{label:'Rajiv Gandhi International Airport',km:[0,40],source:hyd,distanceSource:hyd,estimate:v=>flat(v,v.label==='Sedan'?1550:null)},
 Kochi:{label:'Cochin International Airport',km:[30,35],source:kochi,distanceSource:'https://www.keralatourism.org/adventure-tourism/scuba-diving/kochi',estimate:v=>flat(v,v.label==='Sedan'?1300:v.label==='MPV'?1400:null)},
 Alappuzha:{label:'Cochin International Airport',km:[75,85],source:kochi,distanceSource:'https://www.keralatourism.org/adventure-tourism/paramotoring/alappuzha',estimate:v=>flat(v,v.label==='Sedan'?3100:v.label==='MPV'?3400:null)}
}
const rates:Record<string,number>={Sedan:20,MPV:24,'Tempo traveller':34,'Minibus (17-seat class)':40,'Premium MPV':30,'Premium sedan':35}
const premium='https://quickride.in/hyderabad-to-visakhapatnam-cabs.php'
function intercity(label:string,km:[number,number],source:string,distanceSource:string):Corridor{
 return {label,km,source,distanceSource,estimate:v=>{
  const rate=rates[v.label];if(!rate)return null
  const low=Math.ceil(km[0]*rate/100)*100*v.count,high=Math.ceil(km[1]*rate/100)*100*v.count
  return {amount:high,range:[low,high]}
 }}
}
const mbr='https://www.gozocabs.com/book-taxi/mahabubnagar-visakhapatnam'
const mr='https://gorataxi.com/cab-service/telangana'
const guntur='https://gorataxi.com/cabs/guntur-to-visakhapatnam'
const hydVizag='https://gorataxi.com/cabs/hyderabad-to-visakhapatnam'
const routes:Record<string,Partial<Record<TransferChoice,Corridor>>>={
 Visakhapatnam:{
  mahabubnagar:intercity('Mahabubnagar', [646,690],mr,mbr),
  guntur:intercity('Guntur',[388,405],guntur,guntur),
  hyderabad:intercity('Hyderabad',[585,631],hydVizag,hydVizag)
 },
 Hyderabad:{
  visakhapatnam:intercity('Visakhapatnam',[585,631],hydVizag,hydVizag),
  mahabubnagar:intercity('Mahabubnagar',[95,100],mr,'https://www.makemytrip.com/car-rental/mahabubnagar-hyderabad-cab-services.html'),
  guntur:intercity('Guntur',[300,315],mr,'https://www.easemytrip.com/cabs/guntur-cab-services/')
 }
}
export function vehiclePlan(tier:TourTier,party:number):Vehicle{
 if(tier==='Essential')return {label:'Shared group vehicle',count:1,capacity:party}
 if(tier==='Comfort')return party<=3?{label:'Sedan',count:1,capacity:3}:party<=5?{label:'MPV',count:1,capacity:5}:party<=10?{label:'Tempo traveller',count:1,capacity:10}:{label:'Minibus (17-seat class)',count:1,capacity:12}
 return party<=3?{label:'Premium sedan',count:1,capacity:3}:{label:'Premium MPV',count:Math.ceil(party/5),capacity:5}
}
export function transferReview(tier:TourTier,party:number,pickup:string,drop:string,pickupChoice:TransferChoice,dropChoice:TransferChoice){
 const vehicle=vehiclePlan(tier,party)
 function leg(hub:string,choice:TransferChoice){
  const extra=routes[hub]||{}
  const options=tier==='Essential'?[{id:'base',label:'Published shared meetup in '+hub}]:[
   {id:'base',label:hub+' city limits (included)'},...(airports[hub]?[{id:'airport',label:airports[hub].label}]:[]),...Object.entries(extra).map(([id,c])=>({id,label:c.label+' (intercity)'})),{id:'other',label:'Other locality / outside city limits'}]
  if(tier==='Essential'&&choice!=='base')return {choice,hub,label:'Shared meetup only',amount:null,options,status:'quote-pending' as const}
  if(choice==='base')return {choice,hub,label:tier==='Essential'?'Published shared meetup in '+hub:hub+' city limits',amount:0,options,status:'included' as const}
  const corridor=choice==='airport'?airports[hub]:extra[choice]
  if(corridor){
   const estimate=corridor.estimate(vehicle)
   return {choice,hub,label:corridor.label,amount:estimate?.amount??null,range:estimate?.range,options,status:estimate===null?'quote-pending' as const:'estimated' as const,km:corridor.km,source:choice!=='airport'&&vehicle.label==='Premium sedan'?premium:corridor.source,distanceSource:corridor.distanceSource}
  }
  return {choice,hub,label:'Other locality — quote required',amount:null,options,status:'quote-pending' as const}
 }
 const start=leg(pickup,pickupChoice),end=leg(drop,dropChoice)
 const supplement=start.amount===null||end.amount===null?null:start.amount+end.amount
 return {vehicle,pickup:start,drop:end,supplement,ready:supplement!==null,policy:'Indicative demo transport, not a verified supplier fare. Route vehicle is included; only outside-hub extra legs are priced per vehicle, once for the party. Intercity budget uses upper road-distance band and published class tariff; tolls, driver allowance, permits, taxes and timing need actual quote.'}
}
