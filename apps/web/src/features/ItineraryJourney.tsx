'use client'
import {usePackageText} from './packageLocale'
import {useRef,useState} from 'react'
import type {Tour,TourTier,SightCard} from '../../../../contracts/catalog'
import {highlightLabel} from './routeHighlights'
import type {MealChoice} from './packagePricing'
import {travelImageSources} from '@/lib/travelImageSources'
import './itinerary-journey.css'
function JourneyPhoto({sight,tour}:{sight:SightCard;tour:Tour}){
 const {tr}=usePackageText()
 const [failed,setFailed]=useState(false)
 const area=!sight.image_key&&tour.destination==='araku'&&/valley viewpoint/i.test(sight.description)
 const key=area?'araku-mist':sight.image_key
 const title=highlightLabel(sight)||sight.title
 if(!key||failed)return <div lang="en" className="ri-journey-step"><span aria-hidden="true">{highlightLabel(sight)?'✳':'↗'}</span><div><strong>{title}</strong>{title!==sight.description&&<p lang="en">{sight.description}</p>}</div></div>
 return <article className="ri-journey-photo-card"><div><img loading="lazy" {...travelImageSources(key)} sizes="(max-width:700px) 82vw, 26vw" decoding="async" alt={area?'Araku valley area landscape':sight.image_label||'Destination reference photograph'} onError={()=>setFailed(true)}/><span>{area?tr('Area reference · not exact viewpoint'):sight.image_label||tr('Destination photograph')}</span></div><h4 lang="en">{title}</h4>{title!==sight.description&&<p>{sight.description}</p>}</article>
}
export function ItineraryJourney({tour,tier,meal="included"}:{tour:Tour;tier:TourTier;meal?:MealChoice}){
 const {locale,tr}=usePackageText()
 const days=tour.itinerary||[]
 const [active,setActive]=useState(0)
 const [expanded,setExpanded]=useState(false)
 const refs=useRef<Array<HTMLButtonElement|null>>([])
 const offer=tour.tiers?.[tier],details=offer?.plan_details
 if(!days.length)return <section lang={locale} id="itinerary" className="ri-panel"><h2>{tr("Your itinerary")}</h2><p>{tr("Detailed schedule not published for this demo tour.")}</p></section>
 const day=days[Math.min(active,days.length-1)]
 const sights=day.sights?.length?day.sights:day.activities.map(title=>({title,description:title}))
 const dayIndex=day.day-1
 const select=(i:number)=>{if(i<0||i>=days.length)return;setActive(i);setExpanded(false)}
 const nights=day.overnight.toLowerCase()!=='none'
 return <section lang={locale} id="itinerary" className="ri-panel ri-journey scroll-mt-24">
  <div className="ri-journey-heading"><div><p className="ri-eyebrow">{tr("A day-by-day experience")}</p><h2>{tr("Your itinerary, day by day")}</h2><p>Explore each day, the places you’ll visit and your selected tier’s arrangements.</p></div><span className="ri-journey-tier"><span lang="en">{tier}</span> · {days.length} {tr("days")}</span></div>
  <div className="ri-journey-tabs" role="tablist" aria-label={tr("Itinerary days")}>{days.map((d,i)=><button key={d.day} type="button" role="tab" ref={el=>{refs.current[i]=el}} id={'journey-day-tab-'+d.day} aria-selected={active===i} aria-controls="journey-day-panel" tabIndex={active===i?0:-1} onClick={()=>select(i)} onKeyDown={e=>{let next=i;if(e.key==='ArrowRight')next=(i+1)%days.length;else if(e.key==='ArrowLeft')next=(i-1+days.length)%days.length;else if(e.key==='Home')next=0;else if(e.key==='End')next=days.length-1;else return;e.preventDefault();select(next);refs.current[next]?.focus()}}><span>{tr("DAY")} {String(d.day).padStart(2,'0')}</span><strong lang="en">{d.title}</strong></button>)}</div>
  <div id="journey-day-panel" role="tabpanel" aria-labelledby={'journey-day-tab-'+day.day} className="ri-journey-day" key={day.day}>
    <div className="ri-journey-day-heading"><span className="ri-day-number">{String(day.day).padStart(2,'0')}</span><div><p className="ri-eyebrow">{tr("Day")} {day.day} {tr("of")} {days.length}</p><h3 lang="en">{day.title}</h3></div><span className="ri-day-location">{nights?<>{tr('Overnight')} · <span lang="en">{day.overnight}</span></>:tr('Return day / no overnight')}</span></div>
    <div className="ri-journey-visited"><h4>{tr("Along the way")}</h4><div className="ri-journey-experiences">{sights.map((sight,i)=><JourneyPhoto key={day.day+'-'+i} sight={sight} tour={tour}/>)}</div></div>
    <div className="ri-day-essentials"><div><span aria-hidden="true">⌂</span><div><strong>{tr("Stay")}</strong><p>{nights?<span lang="en">{day.overnight+' · '+(offer?.stay||tour.stay)}</span>:tr('No overnight stay')}</p></div></div><div><span aria-hidden="true">◉</span><div><strong>{tr("Meals")}</strong><p lang="en">{meal==="included"?"Breakfast, lunch and dinner planned":"Self-arranged meals"}</p></div></div></div>
    <button type="button" className="ri-journey-expand" aria-expanded={expanded} aria-controls="day-plan-logistics" onClick={()=>setExpanded(x=>!x)}><span>{tr(expanded?'Hide':'Show')} {tr('travel arrangements & estimated timing')}</span><span aria-hidden="true">{expanded?'−':'+'}</span></button>
    {expanded&&<div id="day-plan-logistics" className="ri-journey-logistics"><div><strong>{tr("Travel & transfers")}</strong><p lang="en">{details?.day_logistics?.[dayIndex]||offer?.transport||tour.transport}</p></div><div><strong>{tr("Timing & pacing · illustrative")}</strong><p lang="en">{details?.day_schedule?.[dayIndex]||offer?.pace||'Confirm timing against the published route.'}</p></div></div>}
    <div className="ri-journey-controls"><button type="button" className="ri-btn ri-btn-outline" disabled={active===0} onClick={()=>select(active-1)}>← {tr("Previous day")}</button><span>{day.day} / {days.length}</span><button type="button" className="ri-btn ri-btn-primary" disabled={active===days.length-1} onClick={()=>select(active+1)}>{tr("Next day")} →</button></div>
  </div>
  <p className="ri-journey-note">{offer?.pace?<span lang="en">{offer.pace}</span>:tr('Travel follows the published route.')} {tr('Photos are destination references; where no verified image is available, activities are presented as text.')}</p>
 </section>
}
