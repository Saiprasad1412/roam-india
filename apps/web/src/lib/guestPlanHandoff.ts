import {guestCustomPreferences,doorRequested} from '../features/customPreferences'
import {packageMealChoice} from '../features/packagePricing'
import type { PlanInput } from '../../../../contracts/trips'
import { validGuestSlug } from './guestWishlist'
import { customerReturn } from './customerNavigation'

export const GUEST_PLAN_KEY='roam:guest-plan-handoff:v1'
export const PUBLIC_TRIP_STOPS=['Visakhapatnam','Araku Valley','Hyderabad','Warangal','Mangaluru','Gokarna','Murudeshwar','Udupi','Bengaluru','Mysuru','Coorg','Kochi','Munnar','Thekkady','Alappuzha','Madurai','Kodaikanal','Rameswaram','Borra Caves','Madikeri','Bylakuppe','Dhanushkodi'] as const
const allowedStops=new Map(PUBLIC_TRIP_STOPS.map(s=>[s.toLowerCase(),s]))
const services=['stay','meals','transport','activities'] as const
const preferences={stay:['Flexible','Hotel','Homestay','Lodge'],meals:['Flexible','Vegetarian','Vegan','Non-vegetarian'],transport:['Flexible','Shared','Private','Self-arranged']}

export type Handoff=Pick<PlanInput,'slug'|'tier'|'meal_option'|'date'|'travelers'|'stay'|'meals'|'transport'|'custom_days'|'custom_stops'|'custom_services'|'transfer_band'|'custom_preferences'>&{path:string;expires:number;needsReview:boolean;dayPlanOmitted:boolean;baselineSignature?:string}
const allowedPath=(path:string)=>(path==='/customize'||path.startsWith('/customize?'))&&!path.includes('?id=')&&customerReturn('?returnTo='+encodeURIComponent(path))===path
function pick<T extends readonly string[]>(choices:T,value:unknown,fallback:T[number]):T[number]{return typeof value==='string'&&choices.includes(value)?value:fallback}
export function safeGuestHandoff(plan:PlanInput,path:string,now=Date.now(),baselineSignature?:string):Handoff|null{
 if(!allowedPath(path)||!Number.isInteger(plan.travelers)||plan.travelers<1||plan.travelers>12)return null
 const slug=validGuestSlug(plan.slug)?plan.slug:null
 const candidate=Array.isArray(plan.custom_stops)?plan.custom_stops.slice(0,12):[]
 const dayPlanOmitted=!slug&&Array.isArray(plan.custom_itinerary)
 const stops=slug?[]:candidate.map(s=>typeof s==='string'?allowedStops.get(s.trim().toLowerCase())||'':'')
 return {path,expires:now+30*60*1000,slug,tier:slug&&['Essential','Comfort','Luxury'].includes(plan.tier||'')?plan.tier:null,
  meal_option:slug?packageMealChoice(plan.tier??null,plan.meal_option):null,
  date:/^\d{4}-\d{2}-\d{2}$/.test(plan.date)?plan.date:'',travelers:plan.travelers,
  stay:pick(preferences.stay,plan.stay,'Flexible'),meals:pick(preferences.meals,plan.meals,'Flexible'),transport:pick(preferences.transport,plan.transport,'Flexible'),
  custom_days:Number.isInteger(plan.custom_days)&&Number(plan.custom_days)>=1&&Number(plan.custom_days)<=14?plan.custom_days:3,
  custom_stops:stops,custom_services:Array.isArray(plan.custom_services)?[...new Set(plan.custom_services.filter(v=>services.includes(v)))]:['stay','meals','transport'],
  transfer_band:pick(['local','regional','intercity','long','unknown'] as const,plan.transfer_band,'unknown'),
  ...(dayPlanOmitted&&/^\/customize\?from=/.test(path)&&typeof baselineSignature==='string'&&/^[0-9a-f]{8}$/.test(baselineSignature)?{baselineSignature}:{}),
  custom_preferences:slug?null:guestCustomPreferences(plan.custom_preferences),
  dayPlanOmitted,needsReview:Boolean((!slug&&plan.custom_preferences&&doorRequested(plan.custom_preferences))||dayPlanOmitted||plan.notes?.trim()||plan.origin_city?.trim()||stops.some(s=>!s))}
}
export function rememberGuestHandoff(plan:PlanInput,path:string,baselineSignature?:string):boolean{
 try{
  const safe=safeGuestHandoff(plan,path,Date.now(),baselineSignature)
  if(!safe)return false
  sessionStorage.setItem(GUEST_PLAN_KEY,JSON.stringify(safe))
  return true
 }catch{return false}
}
export function restoreGuestHandoff(path:string,now=Date.now()):Handoff|null{
 try{
  const raw=JSON.parse(sessionStorage.getItem(GUEST_PLAN_KEY)||'null')
  if(!raw||raw.path!==path||typeof raw.expires!=='number'||raw.expires<=now||raw.expires>now+30*60*1000)return null
  const valid=safeGuestHandoff(raw,path,now)
  return valid?{...valid,expires:raw.expires,dayPlanOmitted:!valid.slug&&(raw.dayPlanOmitted===true||valid.dayPlanOmitted),...(!valid.slug&&raw.dayPlanOmitted===true&&/^\/customize\?from=/.test(path)&&typeof raw.baselineSignature==='string'&&/^[0-9a-f]{8}$/.test(raw.baselineSignature)?{baselineSignature:raw.baselineSignature}:{}),needsReview:Boolean(raw.needsReview||valid.needsReview||raw.dayPlanOmitted===true)}:null
 }catch{return null}
}
export function clearGuestHandoff(){try{sessionStorage.removeItem(GUEST_PLAN_KEY)}catch{/* unavailable */}}