import {PUBLIC_TRIP_STOPS} from '../lib/guestPlanHandoff'
import {PUBLIC_SEARCH_TERMS} from './recentTravel'
import {validGuestSlug} from '../lib/guestWishlist'
import type {PlanInput} from '../../../../contracts/trips'

const stops=new Map<string,string>(PUBLIC_TRIP_STOPS.map(value=>[value.toLowerCase(),value]))
const attractions=new Map(PUBLIC_SEARCH_TERMS.map(value=>[value.toLowerCase(),value]))
const known=(value:unknown,allowed:ReadonlyMap<string,string>)=>typeof value==='string'?allowed.get(value.trim().toLowerCase()):undefined
const serviceLabels={stay:'Accommodation',meals:'Meals',transport:'Transport',activities:'Experiences'} as const
export type DraftShareSelection={route:boolean;days:boolean;activities:boolean;services:boolean}
export const emptyDraftShare:DraftShareSelection={route:false,days:false,activities:false,services:false}
export type PublicSharePackage={slug:string;title:string}
export const MAX_SHARED_PACKAGES=12

export function shareOrigin(value:string):string|null{
 try{
  const url=new URL(value)
  return ['http:','https:'].includes(url.protocol)&&!url.username&&!url.password&&url.pathname==='/'&&!url.search&&!url.hash?url.origin:null
 }catch{return null}
}
export function localShareOrigin(origin:string){
 try{return ['localhost','127.0.0.1','[::1]'].includes(new URL(origin).hostname)}catch{return false}
}
export function shortlistCopy(items:readonly PublicSharePackage[],chosen:readonly string[],origin:string):string{
 const base=shareOrigin(origin)
 if(!base)return ''
 const selected=new Set(chosen.filter(validGuestSlug).slice(0,MAX_SHARED_PACKAGES))
 const seen=new Set<string>()
 const packages=items.filter(item=>validGuestSlug(item.slug)&&selected.has(item.slug)&&!seen.has(item.slug)&&typeof item.title==='string'&&item.title.trim().length>0&&item.title.length<=160&&!/[\u0000-\u001f\u007f]/.test(item.title)&&Boolean(seen.add(item.slug)))
 if(!packages.length)return ''
 return ['Roam India - selected published tour packages',...packages.map(item=>item.title.trim()+'\n'+base+'/packages/'+item.slug),'Illustrative demo catalogue; no reservation or live quote.',...(localShareOrigin(base)?['Links refer to a local preview and may not open on another device.']:[])].join('\n\n')
}
export function draftShareSummary(plan:PlanInput,select:DraftShareSelection):{text:string;omitted:number}{
 if(plan.slug)return {text:'',omitted:0}
 const lines:string[]=[];let omitted=0
 if(select.route){
  const route=(plan.custom_stops??[]).map(value=>known(value,stops))
  omitted+=route.filter(value=>!value).length
  const publicRoute=route.filter(Boolean)
  if(publicRoute.length)lines.push('Recognized public route: '+publicRoute.join(' > '))
 }
 if(select.days&&Number.isInteger(plan.custom_days)&&Number(plan.custom_days)>=1&&Number(plan.custom_days)<=14)lines.push('Planning duration: '+plan.custom_days+' days')
 if(select.activities&&Array.isArray(plan.custom_itinerary)){
  const dayLines:string[]=[]
  for(const [index,day] of plan.custom_itinerary.slice(0,14).entries()){
   const place=known(day.stop,stops)
   if(!place){omitted+=1+(Array.isArray(day.attractions)?day.attractions.length:0);continue}
   const entries=Array.isArray(day.attractions)?day.attractions.slice(0,3).map(value=>known(value,attractions)):[]
   omitted+=entries.filter(value=>!value).length
   const safe=entries.filter(Boolean)
   dayLines.push('Day '+(index+1)+': '+place+(safe.length?' - '+safe.join(', '):''))
  }
  if(dayLines.length)lines.push('Selected public day-plan details:\n'+dayLines.join('\n'))
 }
 if(select.services&&Array.isArray(plan.custom_services)){
  const safe=Object.keys(serviceLabels).filter(key=>plan.custom_services!.includes(key as keyof typeof serviceLabels)).map(key=>serviceLabels[key as keyof typeof serviceLabels])
  lines.push('Requested service categories: '+(safe.length?safe.join(', '):'Itinerary only'))
 }
 if(!lines.length)return {text:'',omitted}
 return {text:['Roam India - selected custom planning summary',...lines,'Personal planning ideas only. No booking, confirmed timing, or supplier arrangement. Private or unrecognized entries are excluded.'].join('\n\n'),omitted}
}
