'use client'
import {useRef,useState} from 'react'
import type {Tour,TourTier,SightCard} from '../../../../contracts/catalog'
import {highlightLabel} from './routeHighlights'
import {travelImageSources} from '@/lib/travelImageSources'
import './itinerary-journey.css'
function JourneyPhoto({sight,tour}:{sight:SightCard;tour:Tour}){
 const [failed,setFailed]=useState(false)
 const area=!sight.image_key&&tour.destination==='araku'&&/valley viewpoint/i.test(sight.description)
 const key=area?'araku-mist':sight.image_key
 const title=highlightLabel(sight)||sight.title
 if(!key||failed)return <div className="ri-journey-step"><span aria-hidden="true">{highlightLabel(sight)?'✳':'↗'}</span><div><strong>{title}</strong>{title!==sight.description&&<p>{sight.description}</p>}</div></div>
 return <article className="ri-journey-photo-card"><div><img loading="lazy" {...travelImageSources(key)} sizes="(max-width:700px) 82vw, 26vw" decoding="async" alt={area?'Araku valley area landscape':sight.image_label||'Destination reference photograph'} onError={()=>setFailed(true)}/><span>{area?'Area reference · not exact viewpoint':sight.image_label||'Destination photograph'}</span></div><h4>{title}</h4>{title!==sight.description&&<p>{sight.description}</p>}</article>
}
export function ItineraryJourney({tour,tier}:{tour:Tour;tier:TourTier}){
 const days=tour.itinerary||[]
 const [active,setActive]=useState(0)
 const [expanded,setExpanded]=useState(false)
 const refs=useRef<Array<HTMLButtonElement|null>>([])
 const offer=tour.tiers?.[tier],details=offer?.plan_details
 if(!days.length)return <section id="itinerary" className="ri-panel"><h2>Your itinerary</h2><p>Detailed schedule not published for this demo tour.</p></section>
 const day=days[Math.min(active,days.length-1)]
 const sights=day.sights?.length?day.sights:day.activities.map(title=>({title,description:title}))
 const dayIndex=day.day-1
 const select=(i:number)=>{if(i<0||i>=days.length)return;setActive(i);setExpanded(false)}
 const nights=day.overnight.toLowerCase()!=='none'
 return <section id="itinerary" className="ri-panel ri-journey scroll-mt-24">
  <div className="ri-journey-heading"><div><p className="ri-eyebrow">A day-by-day experience</p><h2>Your itinerary, day by day</h2><p>Explore each day, the places you’ll visit and your selected tier’s arrangements.</p></div><span className="ri-journey-tier">{tier} · {days.length} days</span></div>
  <div className="ri-journey-tabs" role="tablist" aria-label="Itinerary days">{days.map((d,i)=><button key={d.day} type="button" role="tab" ref={el=>{refs.current[i]=el}} id={'journey-day-tab-'+d.day} aria-selected={active===i} aria-controls="journey-day-panel" tabIndex={active===i?0:-1} onClick={()=>select(i)} onKeyDown={e=>{let next=i;if(e.key==='ArrowRight')next=(i+1)%days.length;else if(e.key==='ArrowLeft')next=(i-1+days.length)%days.length;else if(e.key==='Home')next=0;else if(e.key==='End')next=days.length-1;else return;e.preventDefault();select(next);refs.current[next]?.focus()}}><span>DAY {String(d.day).padStart(2,'0')}</span><strong>{d.title}</strong></button>)}</div>
  <div id="journey-day-panel" role="tabpanel" aria-labelledby={'journey-day-tab-'+day.day} className="ri-journey-day" key={day.day}>
    <div className="ri-journey-day-heading"><span className="ri-day-number">{String(day.day).padStart(2,'0')}</span><div><p className="ri-eyebrow">Day {day.day} of {days.length}</p><h3>{day.title}</h3></div><span className="ri-day-location">{nights?'Overnight · '+day.overnight:'Return day / no overnight'}</span></div>
    <div className="ri-journey-visited"><h4>Along the way</h4><div className="ri-journey-experiences">{sights.map((sight,i)=><JourneyPhoto key={day.day+'-'+i} sight={sight} tour={tour}/>)}</div></div>
    <div className="ri-day-essentials"><div><span aria-hidden="true">⌂</span><div><strong>Stay</strong><p>{nights?day.overnight+' · '+(offer?.stay||tour.stay):'No overnight stay'}</p></div></div><div><span aria-hidden="true">◉</span><div><strong>Meals</strong><p>{details?.day_meals?.[dayIndex]||offer?.meals||tour.meals}</p></div></div></div>
    <button type="button" className="ri-journey-expand" aria-expanded={expanded} aria-controls="day-plan-logistics" onClick={()=>setExpanded(x=>!x)}><span>{expanded?'Hide':'Show'} travel arrangements & estimated timing</span><span aria-hidden="true">{expanded?'−':'+'}</span></button>
    {expanded&&<div id="day-plan-logistics" className="ri-journey-logistics"><div><strong>Travel & transfers</strong><p>{details?.day_logistics?.[dayIndex]||offer?.transport||tour.transport}</p></div><div><strong>Timing & pacing · illustrative</strong><p>{details?.day_schedule?.[dayIndex]||offer?.pace||'Confirm timing against the published route.'}</p></div></div>}
    <div className="ri-journey-controls"><button type="button" className="ri-btn ri-btn-outline" disabled={active===0} onClick={()=>select(active-1)}>← Previous day</button><span>{day.day} / {days.length}</span><button type="button" className="ri-btn ri-btn-primary" disabled={active===days.length-1} onClick={()=>select(active+1)}>Next day →</button></div>
  </div>
  <p className="ri-journey-note">{offer?.pace||'Travel follows the published route.'} Photos are destination references; where no verified image is available, activities are presented as text.</p>
 </section>
}