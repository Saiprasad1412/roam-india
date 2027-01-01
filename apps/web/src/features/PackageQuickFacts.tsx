'use client'
import {usePackageText} from './packageLocale'
import {useState} from 'react'
import type {Tour,TourTier} from '../../../../contracts/catalog'
import type {MealChoice} from './packagePricing'
import {experienceSummary} from './routeHighlights'
export function RouteSchematic({tour}:{tour:Tour}){
 const {tr}=usePackageText()
 const stops=tour.route_stops?.length?tour.route_stops:[tour.pickup,tour.place]
 const [selected,setSelected]=useState(0)
 return <><div className="ri-route-schematic" aria-label={tr('Ordered itinerary stops')}>{stops.map((stop,i)=><div key={i} className="flex items-center gap-2"><button type="button" aria-pressed={i===selected} onClick={()=>setSelected(i)}><small className="block text-muted">{tr('Stop')} {i+1}</small><span lang="en">{stop}</span></button>{i<stops.length-1&&<span aria-hidden="true">→</span>}</div>)}</div><div className="ri-route-schematic-detail"><strong lang="en">{stops[selected]}</strong><p>{tr('Stop')} {selected+1} {tr('of')} {stops.length}. {tr('Route order only, not a navigation map or travel-time guarantee.')}</p></div></>
}
export function PackageQuickFacts({tour,tier,meal='included',selected=true}:{tour:Tour;tier:TourTier;meal?:MealChoice;selected?:boolean}){
 const {locale,tr}=usePackageText()
 const offer=tour.tiers?.[tier],details=offer?.plan_details
 const facts=[
 ['Duration',tour.days+' days · '+Math.max(0,tour.days-1)+' nights','schedule'],
 ['Pickup & return',!selected?'Common meeting point or private door pickup, according to travel style':tier==='Essential'?'Designated shared meeting point in '+tour.pickup+'; exact address/time confirmed with operator':'Door-to-door; origin-specific quote required','pickup'],
 ['Transport',selected?offer?.transport||tour.transport:'Shared group or private vehicle','vehicle'],
 ['Accommodation',selected?offer?.stay||tour.stay:'Accommodation class varies by chosen style','stay'],
 ['Meals',!selected?'All meals included with Essential; optional for Comfort and Luxury':meal==='included'?'Breakfast, lunch and dinner planned':'Self-arranged meals at your own expense','meals'],
 ['Sightseeing',experienceSummary(tour,tier),'sights'],
 ['Taxes & extras','Unlisted costs not included; final quote pending','cost'],
 ['Cancellation','Demo planning only; no real charge or refund','terms']
 ]
 return <section lang={locale} aria-label={tr('Package quick facts')} className="ri-panel mb-6"><div className="flex items-center justify-between gap-3 flex-wrap"><div><p className="ri-eyebrow">Know before you go</p><h2 className="text-2xl font-bold">{tr('Travel at a glance')}</h2></div><span className="ri-eyebrow">{selected?tier:'All travel styles'}</span></div><dl className="ri-scan-facts">{facts.map(([label,value,icon])=><div key={label}><span className="ri-fact-icon" aria-hidden="true">{({schedule:'◷',pickup:'⌖',vehicle:'↔',stay:'⌂',meals:'◉',sights:'✦',cost:'₹',terms:'✓'} as Record<string,string>)[icon]}</span><div><dt>{tr(label)}</dt><dd lang="en">{value}</dd></div></div>)}</dl><div className="flex flex-wrap gap-4 mt-4"><a className="text-brand underline text-sm" href="/terms#cancellation">{tr('Cancellation & refund terms')}</a><a className="text-brand underline text-sm" href="/support">{tr('Contact Support')}</a></div></section>
}

