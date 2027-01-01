'use client'
import {useState} from 'react'
import type {Tour,TourTier,SightCard} from '../../../../contracts/catalog'
import {money} from './tours'
import {travelImageSources} from '@/lib/travelImageSources'
function Photo({file,label}:{file:string;label:string}){
 const [failed,setFailed]=useState(false)
 if(failed)return <div className="grid place-items-center bg-canvas border border-ink/10 rounded-xl min-h-24 text-xs text-muted">Photo reference unavailable</div>
 return <figure className="min-w-0"><img className="w-full aspect-[1.65] object-cover rounded-xl" loading="lazy" {...travelImageSources(file)} sizes="(max-width:700px) 88vw, 35vw" decoding="async" alt={label} onError={()=>setFailed(true)}/><figcaption className="text-xs text-muted mt-1">{label}</figcaption></figure>
}
function Visit({sight,tour}:{sight:SightCard;tour:Tour}){
 const title=sight.title.split(';')[0]
 const areaPhoto=(!sight.image_key && tour.destination==='araku' && /valley viewpoint/i.test(sight.description))?'araku-mist':null
 const image=sight.image_key||areaPhoto
 const logistical=!image&&/meet|transfer|drop|check.?in|check.?out|return|travel|coach|drive|journey|breakfast|lunch|dinner|departure/i.test(title)
 if(!image)return <article className="ri-plan-step">
  <span className="ri-plan-step-icon" aria-hidden="true">{logistical?'↗':'•'}</span>
  <div><p className="ri-eyebrow">{logistical?'Journey step':'Experience'}</p><h4 className="font-semibold text-sm">{title}</h4>{title!==sight.description&&<p className="text-sm text-muted mt-1">{sight.description}</p>}</div>
 </article>
 return <article className="ri-plan-visit">
  <Photo key={image} file={image} label={areaPhoto?'Araku valley area landscape, not the exact viewpoint':sight.image_label||'Destination reference photograph'}/>
  <h4 className="mt-2 font-semibold text-sm">{title}</h4>{title!==sight.description&&<p className="text-sm text-muted mt-1">{sight.description}</p>}
 </article>
}
export function TierDetailedPlan({tour,tier,collapsible=true}:{tour:Tour;tier:TourTier;collapsible?:boolean}){
 const days=tour.itinerary||[]
 const [expanded,setExpanded]=useState<number[]>(()=>days.map(day=>day.day))
 const setDay=(day:number,open:boolean)=>setExpanded(prev=>open?prev.includes(day)?prev:[...prev,day]:prev.filter(value=>value!==day))
 const offer=tour.tiers?.[tier]
 const details=offer?.plan_details
 return <div className="ri-plan-content grid gap-5">
 <div className="ri-panel ri-plan-intro"><p className="ri-eyebrow">{tier} · curated fixed itinerary</p><h2 className="mt-1 font-bold text-2xl">{tour.title}</h2><p className="mt-2">{tour.route_stops?.join(' → ')}</p><p className="text-brand text-xl font-bold mt-2">{money(offer?.price??tour.price)} / person</p><p className="text-muted text-sm">{tier==='Essential'?'Common meetup pickup and return, shared group schedule.':'Door-to-door pickup and return, separate transfer quotation pending confirmed origin.'}</p><p className="mt-2">{offer?.pace}</p></div>
 <section className="grid gap-4">
 <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-xl font-bold">Daily sightseeing &amp; overnight plan</h3>{collapsible&&days.length>1&&<div className="flex flex-wrap gap-2"><button type="button" className="ri-btn ri-btn-outline" disabled={expanded.length===days.length} onClick={()=>setExpanded(days.map(day=>day.day))}>Expand all days</button><button type="button" className="ri-btn ri-btn-outline" disabled={!expanded.length} onClick={()=>setExpanded([])}>Collapse all days</button></div>}</div>
 {days.map(day=>{
 const title=<><p className="ri-eyebrow">Day {day.day}</p><h3 className="text-lg font-bold mt-1">{day.title}</h3></>
 const body=<div className="mt-3">
{details?.day_logistics?.[day.day-1]&&<p className="ri-day-logistics"><strong>Travel &amp; transfers:</strong> {details.day_logistics[day.day-1]}</p>}<div className="grid sm:grid-cols-2 gap-3 mt-4">{(day.sights?.length?day.sights:day.activities.map(title=>({title,description:title}))).map((sight,index)=><Visit key={index} sight={sight} tour={tour}/>)}</div>
 <div className="mt-4 rounded-xl bg-canvas p-4"><h4 className="font-semibold">Overnight: {day.overnight}</h4>{day.overnight.toLowerCase()!=='none'?<><p className="mt-2 text-sm">{offer?.stay??tour.stay}. Representative accommodation class only; property not contracted.</p>{details?.stay_images?.length?<div className="grid sm:grid-cols-2 gap-3 mt-3">{details.stay_images.slice(0,2).map(key=><Photo key={key} file={key} label={key==='kerala'?'Representative houseboat exterior, not a booked vessel':key==='stay-houseboat'?'Representative houseboat common area, not a cabin bedroom or booked vessel':'Representative room class, not a confirmed property or room assignment'}/>)}</div>:null}<ul className="list-disc pl-5 mt-2 text-sm text-muted">{details?.stay_facilities.map((f,i)=><li key={i}>{f}</li>)}</ul></>:<p className="text-sm text-muted">No overnight stay on this day.</p>}</div>
 <p className="text-sm mt-3"><strong>Meals:</strong> {details?.day_meals?.[day.day-1]??details?.dining??offer?.meals??tour.meals}</p><p className="text-sm mt-2"><strong>Visit timing (illustrative):</strong> {details?.day_schedule?.[day.day-1]??offer?.pace}</p>
 </div>
 return collapsible?<details key={day.day} className="ri-panel ri-plan-day-disclosure" open={expanded.includes(day.day)} onToggle={event=>setDay(day.day,event.currentTarget.open)}><summary className="flex min-h-11 items-center justify-between gap-4 cursor-pointer"><div>{title}</div><span aria-hidden="true" className="text-brand text-xl">{expanded.includes(day.day)?'−':'+'}</span></summary>{body}</details>:<article key={day.day} className="ri-panel">{title}{body}</article>
 })}
 </section>
 <div className="ri-panel"><h3 className="font-bold text-xl">Transport, dining and experiences</h3><dl className="grid gap-4 mt-4"><div><dt className="font-semibold">Vehicle</dt><dd>{details?.vehicle_features.join(' · ')||offer?.transport||tour.transport}</dd></div><div><dt className="font-semibold">Meal plan / restaurant class</dt><dd>{details?.dining||offer?.meals||tour.meals}</dd></div><div><dt className="font-semibold">Included activity policy</dt><dd>{details?.activity_policy||offer?.activities||tour.includes}</dd></div><div><dt className="font-semibold">Not included</dt><dd>{tour.exclusions}</dd></div><div><dt className="font-semibold">Price basis &amp; transfer</dt><dd>{tour.price_basis}. {tier==='Essential'?'Fixed common meetup transfer only; independent travel to the pickup point excluded.':'Private tier; additional home-transfer logistics and cost require an origin-based quote. No instant booking while pending.'}</dd></div></dl><p className="text-muted text-sm mt-4">Illustrative demo itinerary. Exact hotel, restaurant, vehicle, admissions and availability are not contracted. <a className="text-brand underline" href="/photo-credits">Photography credits</a>.</p></div>
 </div>
}
