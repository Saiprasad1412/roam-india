import type {Tour,TourTier} from '../../../../contracts/catalog'
import {routeHighlights,experienceSummary} from './routeHighlights'
const icons={
 stay:<><path d="M3 18V7m18 11v-6a3 3 0 0 0-3-3H9v9M3 15h18"/><path d="M5 9h2a2 2 0 0 1 2 2v1H5z"/></>,
 meals:<><path d="M5 3v6m3-6v6M3 9h7m-3 0v12M17 3c-3 2-4 5-4 9h4v9M17 3v9"/></>,
 ride:<><path d="m5 7 2-4h10l2 4v10H5zM2 17h20M8 17v3m8-3v3M5 8h14"/><path d="M8 13h1m6 0h1"/></>,
 sights:<><path d="m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4z"/></>,
} as const
function Icon({type}:{type:keyof typeof icons}){return <span className="ri-inclusion-icon"><svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[type]}</svg></span>}
export function TierInclusions({tour,tier}:{tour:Tour;tier:TourTier}){
 const offer=tour.tiers?.[tier],details=offer?.plan_details
 const nights=tour.itinerary?.filter(d=>d.overnight.toLowerCase()!=='none').length??Math.max(0,tour.days-1)
 const mealPolicy=new Map<string,number>()
 for(const meal of details?.day_meals||[])mealPolicy.set(meal,(mealPolicy.get(meal)||0)+1)
 const plans=[...mealPolicy.entries()]
 return <section className="ri-panel ri-inclusions"><header><div><p className="ri-eyebrow">Your chosen experience</p><h2>What your {tier} tier includes</h2></div><span className="ri-inclusion-badge">{tier} · {moneyLabel(offer?.price??tour.price)}</span></header>
 <p className="ri-inclusion-lead">{tour.days} {tour.days===1?'day':'days'} · {nights} {nights===1?'night':'nights'} · {tier==='Essential'?'Shared group travel':'Private road transfers'}. These are planned inclusions for the selected tier, not confirmed supplier arrangements.</p>
 <div className="ri-inclusions-grid">
  <article><Icon type="stay"/><h3>Accommodation</h3><strong>{nights?String(nights)+(nights===1?' night':' nights'): 'Day trip · no overnight stay'}</strong><p>{offer?.stay??tour.stay}</p>{nights>0&&details?.stay_facilities?.length?<ul>{details.stay_facilities.slice(0,3).map((s,i)=><li key={i}>{s}</li>)}</ul>:null}</article>
  <article><Icon type="meals"/><h3>Meals & dining</h3><strong>{offer?.meals??tour.meals}</strong>{plans.length?<ul>{plans.map(([meal,count])=><li key={meal}>{meal} <span>· {count} {count===1?'day':'days'}</span></li>)}</ul>:null}<p>Unlisted meals remain at your own expense.</p></article>
  <article><Icon type="ride"/><h3>Transport & transfers</h3><strong>{tier==='Essential'?'Common meetup & return':tier==='Comfort'?'Private AC vehicle · door pickup':'Premium private vehicle · door pickup'}</strong><p>{offer?.transport??tour.transport}</p>{details?.vehicle_features?.length?<ul>{details.vehicle_features.slice(0,3).map((x,i)=><li key={i}>{x}</li>)}</ul>:null}<p className="ri-inclusion-policy">{tier==='Essential'?'Published route start: '+tour.pickup+'. Independent travel to meetup excluded.':'Door pickup and return require a separate origin-based transfer quote. No confirmed pickup time.'}</p></article>
  <article><Icon type="sights"/><h3>Sightseeing & activities</h3><strong>Curated {tour.days}-day itinerary</strong>{tier==='Essential'?<ul>{routeHighlights(tour).map((h,i)=><li key={i}>{h}</li>)}</ul>:<p>{experienceSummary(tour,tier)}</p>}<p>{tour.guide}</p><p className="ri-inclusion-policy">Listed allowances are illustrative; access and admissions depend on confirmation.</p></article>
 </div>
 <div className="ri-inclusion-exclusions"><div><h3>Not included</h3><p>{tour.exclusions}</p></div><p>Taxes and unlisted extras are not included in the displayed starting estimate. No property, restaurant, vehicle or ticket is booked.</p></div>
 </section>
}
function moneyLabel(price:number){return '₹'+price.toLocaleString('en-IN')+' / person'}