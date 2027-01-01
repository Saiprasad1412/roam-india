import {itineraryError,type DayPlan} from './customItinerary'
const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value)
const clean=(value:unknown,max:number):string|null=>typeof value==='string'&&value.trim().length>0&&value.trim().length<=max&&!/[\u0000-\u001f\u007f]/.test(value)?value.trim():null
const slugPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/
export function validBaselineSlug(value:unknown):value is string{return typeof value==='string'&&value.length<=80&&slugPattern.test(value)}
export function parseCustomSource(query:URLSearchParams){
 if(!query.has('from'))return null
 if([...query.keys()].some(key=>key!=='from'&&key!=='travelers')||query.getAll('from').length!==1||query.getAll('travelers').length>1)return false
 const slug=query.get('from'),quantity=query.get('travelers')
 if(!validBaselineSlug(slug)||quantity!==null&&!/^([1-9]|1[0-2])$/.test(quantity))return false
 return {slug,travelers:quantity===null?2:Number(quantity)}
}
export function customSourceLink(slug:string,travelers:number){
 return validBaselineSlug(slug)&&Number.isInteger(travelers)&&travelers>=1&&travelers<=12?'/customize?from='+slug+'&travelers='+travelers:null
}
export type PackageBaseline={slug:string;title:string;stops:string[];days:number;itinerary:DayPlan[];signature:string}
const aliases:Record<string,string[]>={'Visakhapatnam':['vizag'],'Araku Valley':['araku'],'Mysuru':['mysore'],'Madikeri':['coorg']}
const word=(text:string,needle:string)=>new RegExp('(?:^|[^a-z])'+needle.toLowerCase().replace(/[.*+?^\${}()|[\]\\]/g,'\\$&')+'(?:$|[^a-z])','i').exec(text)?.index
function dayStop(title:string,overnight:string,route:string[],attractions:string[],index:number,n:number,end:string,previous:string|null){
 const exact=route.find(stop=>stop.toLowerCase()===overnight.toLowerCase())
 if(exact)return exact
 if(new Set(route).size===1)return route[0]
 if(index===n-1&&!attractions.length)return end
 const matches=[...new Set(route)].flatMap(stop=>{
  const starts=[stop,...(aliases[stop]??[])].map(value=>word(title,value)).filter((value):value is number=>value!==undefined)
  return starts.length?[{stop,index:Math.min(...starts)}]:[]
 }).sort((a,b)=>a.index-b.index)
 if(matches.length)return matches[0].stop
 if(previous)return previous
 return route[Math.min(index,route.length-1)]
}
function publicSights(day:Record<string,unknown>,remaining:number):string[]{
 // Use only actual published sight titles, not inferred activities, descriptions, or tier commitments.
 if(!Array.isArray(day.sights))return []
 const list:string[]=[],seen=new Set<string>()
 for(const raw of day.sights){
  if(!record(raw)||typeof raw.title!=='string')continue
  const name=clean(raw.title.split(';')[0],80)
  if(!name)continue
  // Explicit logistics rather than general terms like "walk" or "food tasting".
  if(/^(travel\s*&\s*transfers|pickup|early .+ pickup|board the houseboat|breakfast|lunch|dinner|road journey|road return|road transfer|drive to|return to|evening return|hotel check.?in|.+ hotel check.?in|lodge check.?in)/i.test(name)&&!/^(coffee|food|tea)/i.test(name))continue
  const sight=name.replace(/\s+and check.?in$/i,'').trim()
  if(!sight||seen.has(sight.toLowerCase()))continue
  seen.add(sight.toLowerCase());list.push(sight)
  if(list.length>=Math.min(3,remaining))break
 }
 return remaining>0?list:[]
}
function fingerprint(value:unknown){const text=JSON.stringify(value);let hash=2166136261;for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619);return (hash>>>0).toString(16).padStart(8,'0')}
export function publishedPackageBaseline(value:unknown,requestedSlug:string):PackageBaseline|null{
 if(!record(value)||value.slug!==requestedSlug||!validBaselineSlug(requestedSlug)||value.demo!==true||value.currency!=='INR'||!clean(value.title,200)||!Number.isInteger(value.days)||Number(value.days)<1||Number(value.days)>14||!Array.isArray(value.route_stops)||value.route_stops.length<1||value.route_stops.length>12||!Array.isArray(value.itinerary)||value.itinerary.length!==value.days)return null
 const stops=value.route_stops.map(stop=>clean(stop,80))
 if(stops.some(stop=>stop===null))return null
 const route=stops as string[],days=Number(value.days)
 const endpoint=value.end_city
 const end=typeof endpoint==='string'?route.find(stop=>stop.toLowerCase()===endpoint.toLowerCase()):undefined
 const itinerary:DayPlan[]=[],seenDays=new Set<number>()
 let remaining=18,previous:string|null=null
 for(const [index,raw] of value.itinerary.entries()){
  if(!record(raw)||raw.day!==index+1||seenDays.has(index+1)||!clean(raw.title,200)||!clean(raw.overnight,80))return null
  seenDays.add(index+1)
  const attractions=publicSights(raw,remaining)
  const stop=dayStop(String(raw.title),String(raw.overnight),route,attractions,index,days,end??route[route.length-1],previous)
  itinerary.push({stop,attractions});remaining-=attractions.length;previous=stop
 }
 if(itineraryError(itinerary,days,route))return null
 return {slug:requestedSlug,title:String(value.title).trim(),stops:route,days,itinerary,signature:fingerprint({slug:requestedSlug,route,days,itinerary})}
}
export function unchangedBaselineSignature(baseline:PackageBaseline|null,stops:readonly string[],days:number,plan:readonly DayPlan[]|null){
 if(!baseline||days!==baseline.days||JSON.stringify(stops.map(value=>value.trim()))!==JSON.stringify(baseline.stops)||JSON.stringify(plan)!==JSON.stringify(baseline.itinerary))return undefined
 return baseline.signature
}
export function canRestoreBaseline(baseline:PackageBaseline|null,signature:unknown,stops:unknown,days:unknown){
 return !!baseline&&signature===baseline.signature&&days===baseline.days&&JSON.stringify(stops)===JSON.stringify(baseline.stops)
}
