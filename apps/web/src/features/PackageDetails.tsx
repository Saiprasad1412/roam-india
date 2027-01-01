'use client'
import {useRef,useState} from 'react'
import {usePackageText} from './packageLocale'
import type {TourTier} from '../../../../contracts/catalog'
import {TierDetailedPlan} from './TierDetailedPlan'
import {experienceSummary} from './routeHighlights'
import {ItineraryJourney} from './ItineraryJourney'
import {TierInclusions} from './TierInclusions'
import {RelatedTours} from './RelatedTours'
import {RecentlyViewedTrips} from './RecentlyViewedTrips'
import {MAX_TRAVELLERS,validTravellers,packageEstimate,packagePriceRange,packageMealPrice,type MealChoice} from './packagePricing'
import {PackageGallery} from './PackageGallery'
import {PackageQuickFacts} from './PackageQuickFacts'
import {PackageRouteMap} from './PackageRouteMap'
import {Header} from '@/components/Header'
import {money,type Tour} from './tours'
import './package-detail-review.css'

const names:TourTier[]=['Essential','Comfort','Luxury']
export function PackageDetails({tour,initialTier,initialTravellers=1,initialMeal}:{tour:Tour;initialTier?:TourTier;initialTravellers?:number;initialMeal?:MealChoice}) {
 const {locale,tr}=usePackageText(),dialog=useRef<HTMLDialogElement>(null)
 const [tier,setTier]=useState<TourTier|undefined>(initialTier&&tour.tiers?.[initialTier]?initialTier:undefined)
 const [privateMeal,setPrivateMeal]=useState<MealChoice>(initialMeal==='included'?'included':'self-arranged')
 const [quantity,setQuantity]=useState(validTravellers(initialTravellers)?initialTravellers:1)
 const [date,setDate]=useState('')
 const active=tier??'Essential',meal:MealChoice=active==='Essential'?'included':privateMeal,offer=tour.tiers?.[active]
 const price=offer?(packageMealPrice(offer,active,meal,tour.days)??tour.price):tour.price
 const range=packagePriceRange(tour),estimate=tier?packageEstimate(price,quantity):null
 const today=new Date(Date.now()+330*60000).toISOString().slice(0,10)
 const valid=validTravellers(quantity)&&(!date||date>today)
 const checkout=tier&&valid?'/checkout?'+new URLSearchParams({package:tour.slug,tier,meal,travelers:String(quantity),...(date?{date}:{})}):undefined
 const custom=validTravellers(quantity)?'/customize?'+new URLSearchParams({from:tour.slug,travelers:String(quantity)}):undefined
 const displayRange=(a:number,b:number)=>a===b?money(a):money(a)+' – '+money(b)
 function select(name:TourTier){setTier(name)}
 function cardPrice(name:TourTier){const o=tour.tiers?.[name];return o?displayRange(packageMealPrice(o,name,name==='Essential'?'included':'self-arranged',tour.days)??o.price,packageMealPrice(o,name,'included',tour.days)??o.price):'Not listed'}
 return <><Header/><main lang={locale} id="main-content" tabIndex={-1} className="ri-shell ri-detail py-8 lg:py-10">
 <nav className="text-sm text-muted" aria-label={tr('Breadcrumb')}><a href="/">{tr('Home')}</a> / <a href="/packages" className="text-brand font-semibold">{tr('Tour packages')}</a> / <span lang="en">{tour.title}</span></nav>
 <section className="ri-page-lead ri-detail-lead"><p className="ri-eyebrow" lang="en">{tour.region} · {tour.days} {tr(tour.days===1?'day':'days')} · {Math.max(0,tour.days-1)} {tr('nights')}</p><h1 lang="en">{tour.title}</h1><p lang="en">{tour.place}</p></section>
 {locale==='te'&&<p className="text-sm text-muted mb-4">{tr('Source details remain in English; translated interface only.')}</p>}
 <section className="ri-package-hero-grid grid gap-5 items-stretch mb-6">
 <PackageGallery tour={tour}/>
 <section id="journey-overview" className="ri-panel ri-journey-overview scroll-mt-24" aria-labelledby="journey-overview-heading">
 <p className="ri-eyebrow">{tr('Overview of your journey')}</p><h2 id="journey-overview-heading">{tier?tr('Selected travel style'):'Choose your travel experience'}</h2>
 <div className="ri-overview-price" aria-live="polite"><small>{tier?tr('Estimated price per person'):'Estimated range per person'} {tier?'· '+tier:''}</small><strong>{tier?money(price):displayRange(range.min,range.max)}</strong><span>Demo package price · no real charge</span></div>
 <p className="ri-overview-summary">{tier?tier==='Essential'?'Shared group transport, common meeting point and all meals planned.':'Private vehicle and door-to-door pickup/return; origin-based transfer quote required.':'Three travel styles. See the comparison below to select your preferred arrangement.'}</p>
 <div className="ri-party-control"><label htmlFor="package-travellers">{tr('Travellers')}</label><div className="ri-seat-stepper"><button type="button" aria-label={tr('Decrease travellers')} disabled={quantity<=1} onClick={()=>setQuantity(n=>Math.max(1,Math.min(MAX_TRAVELLERS,n-1)))}>−</button><input id="package-travellers" type="number" min={1} max={MAX_TRAVELLERS} value={quantity||''} onChange={e=>setQuantity(Number(e.target.value))} aria-invalid={!validTravellers(quantity)}/><button type="button" aria-label={tr('Increase travellers')} disabled={quantity>=MAX_TRAVELLERS} onClick={()=>setQuantity(n=>Math.min(MAX_TRAVELLERS,n+1))}>+</button></div></div>
 <label className="ri-overview-date">Preferred departure date <span>(optional)</span><input type="date" min={new Date(Date.now()+330*60000+86400000).toISOString().slice(0,10)} value={date} onChange={e=>setDate(e.target.value)} aria-invalid={!!date&&date<=today}/></label>
 {tier&&tier!=='Essential'&&<fieldset className="ri-overview-meals"><legend>Meal preference</legend><label><input type="radio" name="meal-option" checked={meal==='self-arranged'} onChange={()=>setPrivateMeal('self-arranged')}/> Self-arranged <strong>{money(packageMealPrice(offer,tier,'self-arranged',tour.days)??tour.price)}</strong></label><label><input type="radio" name="meal-option" checked={meal==='included'} onChange={()=>setPrivateMeal('included')}/> All meals planned <strong>{money(packageMealPrice(offer,tier,'included',tour.days)??tour.price)}</strong></label></fieldset>}
 <div className="ri-overview-subtotal" aria-live="polite"><span>Package subtotal</span><strong>{validTravellers(quantity)?estimate?money(estimate.subtotal):displayRange(range.min*quantity,range.max*quantity):'Select 1–12 travellers'}</strong></div>
 {tier?<a href={checkout} aria-disabled={!valid} className="ri-btn ri-btn-primary w-full">Continue to checkout</a>:<a href="#travel-style" className="ri-btn ri-btn-primary w-full">{tr('Choose travel style')}</a>}
 <p className="text-xs text-muted">The checkout uses a simulated full-package payment. No real charge or supplier reservation. Taxes, unlisted extras and private transfer quotes remain separate.</p>
 </section></section>
 {tour.tiers&&Object.keys(tour.tiers).length>0&&<section id="travel-style" className="ri-panel ri-tier-panel mb-6 scroll-mt-24">
 <div className="ri-style-heading"><div><p className="ri-eyebrow">Designed for the way you travel</p><h2 className="text-2xl font-bold">{tr('Choose your travel style')}</h2><p className="text-muted mt-2">One core route, three curated options. Select a travel style to update the package price and checkout.</p></div><a href={custom} aria-disabled={!custom} className="ri-btn ri-btn-outline">Customize This Trip</a></div>
 <div className="ri-tier-table mt-5 overflow-x-auto rounded-xl border border-ink/10" tabIndex={0} aria-label={tr('Scrollable tier comparison')}><table className="min-w-[640px] w-full text-left text-sm"><thead><tr><th scope="col">Travel style</th>{names.map(name=><th scope="col" key={name} className={tier===name?'ri-style-selected':''}><button type="button" aria-pressed={tier===name} className="ri-style-select" data-style={name.toLowerCase()} onClick={()=>select(name)}><strong>{name}</strong><small>{cardPrice(name)} / person</small><span>{tier===name?'✓ Selected':'Select '+name}</span></button></th>)}</tr></thead><tbody>
 {(['Pickup & return','Private vehicle','Travel style','Core itinerary','Stay','Meals','Transport','Activities','Day pacing'] as const).map(label=><tr key={label}><th scope="row">{tr(label)}</th>{names.map(name=>{const o=tour.tiers?.[name];const value=label==='Pickup & return'?(name==='Essential'?'Common meeting point':'Door-to-door; quote pending'):label==='Travel style'?(name==='Essential'?'Shared group':name==='Comfort'?'Private family / your group':'Premium private / your group'):label==='Private vehicle'?(name==='Essential'?'— Shared':'✓ Included'):label==='Core itinerary'?'✓ Included':label==='Stay'?o?.stay:label==='Meals'?(name==='Essential'?'Breakfast, lunch and dinner included':'Optional breakfast, lunch and dinner package; or self-arranged'):label==='Transport'?o?.transport:label==='Activities'?experienceSummary(tour,name):o?.pace;return <td key={name} className={tier===name?'ri-style-selected':''} data-style={name.toLowerCase()} lang="en">{value||'Not listed'}</td>})}</tr>)}
 </tbody></table></div>
 <div className="flex flex-wrap gap-3 items-center justify-between mt-4"><p className="text-sm text-muted" aria-live="polite">{tier?'Selected: '+tier:'Select a tier to see personalized price and details.'}</p><button className="ri-btn ri-btn-outline" disabled={!tier} onClick={()=>dialog.current?.showModal()}>View detailed plan{tier?' · '+tier:''}</button>{tier&&<a href="#journey-overview" className="text-brand underline font-semibold">Review estimate ↑</a>}</div>
 </section>}
 <PackageQuickFacts tour={tour} tier={active} meal={meal} selected={!!tier}/>
 <dialog ref={dialog} aria-labelledby="detailed-plan-title" className="ri-plan-dialog m-auto w-[94vw] max-w-5xl max-h-[91dvh] overflow-auto rounded-2xl bg-canvas p-4 lg:p-7 text-ink backdrop:bg-ink/60"><form method="dialog" className="sticky top-0 z-10 flex items-center gap-3 justify-between p-3 bg-white rounded-xl mb-4"><h2 id="detailed-plan-title" className="font-bold text-lg">{active} {tr('detailed plan')}</h2><button className="ri-btn ri-btn-outline">{tr('Close')}</button></form><TierDetailedPlan tour={tour} tier={active} meal={meal}/></dialog>
 <div className="space-y-7"><ItineraryJourney tour={tour} tier={active} meal={meal}/><TierInclusions tour={tour} tier={active} meal={meal}/></div>
 <section id="route-map" className="ri-panel mt-8 mb-7 scroll-mt-24" aria-labelledby="route-map-heading"><p className="ri-eyebrow">{tr('The route')}</p><h2 id="route-map-heading" className="text-2xl font-bold mt-2">Explore your journey on the map</h2><PackageRouteMap key={tour.slug} tour={tour}/></section>
 <RelatedTours tour={tour} tier={active} travellers={quantity} meal={meal}/><RecentlyViewedTrips currentSlug={tour.slug}/>
 <div className="ri-package-mobile-book"><div><small>Estimated subtotal</small><strong>{validTravellers(quantity)?estimate?money(estimate.subtotal):displayRange(range.min*quantity,range.max*quantity):'Select travellers'}</strong></div><a className="ri-btn ri-btn-primary" href={tier?checkout:'#travel-style'} aria-disabled={!!tier&&!valid}>{tier?'Checkout':'Choose style'}</a></div>
 </main></>
}
