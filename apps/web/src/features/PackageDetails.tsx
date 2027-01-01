'use client'
import {usePackageText} from './packageLocale'

import { useRef, useState } from 'react'
import type {TourTier} from '../../../../contracts/catalog'
import { TierDetailedPlan } from './TierDetailedPlan'
import { experienceSummary } from './routeHighlights'
import { ItineraryJourney } from './ItineraryJourney'
import { TierInclusions } from './TierInclusions'
import { RelatedTours } from './RelatedTours'
import {RecentlyViewedTrips} from './RecentlyViewedTrips'
import { DepartureHolds } from './DepartureHolds'
import {PriceEstimate} from './PriceEstimate'
import {MAX_TRAVELLERS,validTravellers,packageEstimate} from './packagePricing'
import {PackageGallery} from './PackageGallery'
import {PackageQuickFacts} from './PackageQuickFacts'
import {PackageRouteMap} from './PackageRouteMap'
import { Header } from '@/components/Header'
import { money, type Tour } from './tours'

export function PackageDetails({tour,initialTier='Essential',initialTravellers=1,initialDeparture}:{tour:Tour;initialTier?:TourTier;initialTravellers?:number;initialDeparture?:string}) {
 const {locale,tr}=usePackageText()
  const dialog=useRef<HTMLDialogElement>(null)
  const [tier,setTier]=useState<TourTier>(tour.tiers?.[initialTier]?initialTier:'Essential')
  const [quantity,setQuantity]=useState(validTravellers(initialTravellers)?initialTravellers:1)
  const start=tier==='Essential'?'meetup':'door'
  const selected=tour.tiers?.[tier]
  const price=selected?.price??tour.price
  const estimate=packageEstimate(price,quantity)
  return <><Header/><main lang={locale} id="main-content" tabIndex={-1} className="ri-shell ri-detail py-8 lg:py-10">
    <nav className="text-sm text-muted" aria-label={tr("Breadcrumb")}><a href="/">{tr("Home")}</a> <span aria-hidden="true"> / </span><a href="/packages" className="text-brand font-semibold">{tr("Tour packages")}</a> <span aria-hidden="true"> / </span> <span lang="en">{tour.title}</span></nav>
    <section className="ri-page-lead ri-detail-lead"><p className="ri-eyebrow"><span lang="en">{tour.region}</span> · {tr("Demo itinerary")}</p><h1 lang="en">{tour.title}</h1><p>{tour.days} {tr(tour.days===1?"day":"days")} · {tr("Pickup in")} <span lang="en">{tour.pickup} · {tour.operator_name}</span></p></section>
    {locale==="te"&&<p className="text-sm text-muted mb-4">{tr("Source details remain in English; translated interface only.")}</p>}
    <section className="ri-package-hero-grid grid lg:grid-cols-[1.25fr_1fr] gap-5 items-stretch mb-6">
      <PackageGallery tour={tour}/>
      <div className="ri-panel flex flex-col justify-center"><p className="ri-eyebrow">{tr("The route")}</p><h2 className="mt-2 text-xl font-bold">{tr("Overview of your journey")}</h2><p className="mt-4 text-base font-semibold leading-relaxed" lang="en">{(tour.route_stops?.length?tour.route_stops:[tour.pickup,tour.place,tour.end_city||tour.pickup]).join(" → ")}</p><p className="mt-4 text-sm text-muted">{tr("Start:")} <span lang="en">{tour.pickup}</span> · {tr("End:")} <span lang="en">{tour.end_city||tour.pickup}</span></p><div className="ri-detail-quickquote"><div><small>{tr("Estimated price per person")}</small><strong>{money(price)}</strong><span> · {tier}</span><small>{estimate?locale==='te'?money(estimate.subtotal)+' · '+estimate.travellers+' '+tr(estimate.travellers===1?'traveller':'travellers'):money(estimate.subtotal)+' for '+estimate.travellers+' traveller'+(estimate.travellers===1?'':'s'):tr('Select travellers')}</small></div><a href="#travel-style" className="ri-btn ri-btn-primary">{tr("Choose travel style")}</a></div><a href="/photo-credits" className="text-xs text-muted block mt-2 underline">{tr("Photo credits")}</a></div>
    </section>
    <PackageQuickFacts tour={tour} tier={tier}/>
    {tour.tiers&&Object.keys(tour.tiers).length>0&&<section id="travel-style" className="ri-panel ri-tier-panel mb-6 scroll-mt-24">
      <h2 className="text-2xl font-bold">{tr("Choose your travel style")}</h2><p className="text-muted mt-2">{tr("One core route, three curated tiers. Compare facilities, inclusions and flexibility before choosing.")}</p>
      <fieldset className="grid md:grid-cols-3 gap-4 mt-5"><legend className="sr-only">{tr("Travel tier")}</legend>{(['Essential','Comfort','Luxury'] as TourTier[]).map(name=>{const offer=tour.tiers?.[name];return offer&&<label key={name} className={'ri-tier-choice cursor-pointer rounded-xl border p-4 '+(tier===name?'border-brand bg-brand/5':'border-ink/15')}><div className="flex items-center gap-2"><input type="radio" name="travel-tier" value={name} checked={tier===name} onChange={()=>setTier(name)} className="accent-brand"/><strong className="text-lg">{name}</strong></div><p className="mt-2 text-2xl font-bold text-brand">{money(offer.price)} <span className="text-xs font-normal">{tr("/ person")}</span></p><p className="text-sm font-semibold mt-2">{tr(name==='Essential'?'Shared group · fixed meetup':'Private tier · door pickup/return')}</p><p className="mt-2 text-sm text-muted" lang="en">{offer.stay}</p></label>})}</fieldset>
      <div className="ri-tier-table mt-5 overflow-x-auto rounded-xl border border-ink/10" tabIndex={0} aria-label={tr("Scrollable tier comparison")}><table className="min-w-[650px] w-full text-left text-sm [&_th]:p-3 [&_td]:p-3"><thead className="bg-canvas"><tr><th scope="col">{tr("Travel style comparison")}</th>{(['Essential','Comfort','Luxury'] as const).map(name=><th scope="col" key={name}>{name}</th>)}</tr></thead><tbody className="divide-y divide-ink/10">
      {(['Pickup & return','Private vehicle','Travel style','Core itinerary','Stay','Meals','Transport','Activities','Day pacing'] as const).map(label=><tr key={label}><th scope="row" className="font-semibold">{tr(label)}</th>{(['Essential','Comfort','Luxury'] as const).map(name=>{const offer=tour.tiers?.[name];const yes=(label==='Private vehicle'?name!=='Essential':true);const value=label==='Pickup & return'?(name==='Essential'?'Fixed common meetup':'Door-to-door; quote pending'):label==='Travel style'?(name==='Essential'?'Shared group':name==='Comfort'?'Private family / your group':'Premium private / your group'):label==='Private vehicle'||label==='Core itinerary'?(yes?'✓ Included':'✕ Not included'):label==='Stay'?offer?.stay:label==='Meals'?offer?.meals:label==='Transport'?offer?.transport:label==='Activities'?experienceSummary(tour,name):offer?.pace;return <td key={name} lang={["Stay","Meals","Transport","Activities","Day pacing"].includes(label)?"en":locale} className="align-top text-muted">{tr(value||'Not listed')}</td>})}</tr>)}
      </tbody></table></div><div className="flex flex-wrap items-center justify-between gap-3 mt-5"><p className="font-semibold">{tr("Selected:")} <span lang="en">{tier}</span></p><button className="ri-btn ri-btn-primary" onClick={()=>dialog.current?.showModal()}>{tr("View detailed plan")} · <span lang="en">{tier}</span></button></div><div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 pt-4"><p className="text-sm text-muted">{locale==="te"?"మీ సొంత ప్రయాణ ప్రణాళిక కావాలా? ఈ మార్గాన్ని మార్చుకోవచ్చు.":"Prefer your own itinerary? Use this route as a starting point."}</p><a href={validTravellers(quantity)?`/customize?from=${tour.slug}&travelers=${quantity}`:undefined} aria-disabled={!validTravellers(quantity)} className="ri-btn ri-btn-outline">{locale==="te"?"ఈ ప్రయాణాన్ని మీకు అనుగుణంగా మార్చుకోండి":"Customize This Trip"}</a></div>
    </section>}
    <dialog ref={dialog} aria-labelledby="detailed-plan-title" className="ri-plan-dialog m-auto w-[94vw] max-w-5xl max-h-[91dvh] overflow-auto rounded-2xl bg-canvas p-4 lg:p-7 text-ink backdrop:bg-ink/60"><form method="dialog" className="sticky top-0 z-10 flex items-center gap-3 justify-between p-3 bg-white rounded-xl mb-4"><h2 id="detailed-plan-title" className="font-bold text-lg"><span lang="en">{tier}</span> {tr("detailed plan")}</h2><button className="ri-btn ri-btn-outline">{tr("Close")}</button></form><TierDetailedPlan tour={tour} tier={tier}/></dialog>
    <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="space-y-7 min-w-0">
        <ItineraryJourney tour={tour} tier={tier}/>
        <TierInclusions tour={tour} tier={tier}/>

      </div>
      <aside className="ri-panel ri-booking-summary lg:sticky lg:top-24"><p className="ri-eyebrow">{tr("Plan this getaway")}</p><p className="mt-3 text-xs text-muted">{tr("Estimated price per person")}</p><p className="my-2"><strong className="text-4xl tracking-tight text-brand">{money(selected?.price??tour.price)}</strong><span className="text-sm text-muted"> {tr("/ person")}</span></p>
        <p lang="en" className="text-sm text-muted font-semibold mb-2">{tour.price_basis}</p><div className="ri-party-control"><label htmlFor="package-travellers">{tr("Travellers")}</label><div className="ri-seat-stepper"><button type="button" aria-label={tr("Decrease travellers")} disabled={quantity<=1} onClick={()=>setQuantity(n=>Math.max(1,Math.min(MAX_TRAVELLERS,n-1)))}>−</button><input id="package-travellers" type="number" min={1} max={MAX_TRAVELLERS} value={quantity||''} onChange={e=>setQuantity(Number(e.target.value))} aria-invalid={!validTravellers(quantity)}/><button type="button" aria-label={tr("Increase travellers")} disabled={quantity>=MAX_TRAVELLERS} onClick={()=>setQuantity(n=>Math.min(MAX_TRAVELLERS,n+1))}>+</button></div>{!validTravellers(quantity)&&<p role="alert" className="text-sm text-red-800">Choose 1–12 travellers.</p>}</div><PriceEstimate price={price} travellers={quantity} tier={tier}/><p className="text-sm text-muted">{tr(start==='door'?'Package subtotal only. Additional door pickup/drop cost and timing require a separate route quote.':'Choose dates and group size for the fixed common meetup pickup and return.')} {tr('Review the estimated total before creating a demo booking.')}</p>
        <a href={validTravellers(quantity)?`/customize?package=${tour.slug}&tier=${tier}&start=${start}&travelers=${quantity}`:undefined} aria-disabled={!validTravellers(quantity)} className="ri-btn ri-btn-primary w-full mt-5">{tr(start==='door'?'Request pickup estimate':'Choose dates & travellers')}</a>
        <a href={`/cost-calculator?package=${tour.slug}&tier=${tier}&travelers=${validTravellers(quantity)?quantity:1}`} className="ri-btn ri-btn-outline w-full mt-3">{tr("Estimate complete trip cost")}</a>
        <div className="border-t border-ink/10 mt-3 pt-4 grid gap-3">
          <a href="#departures" className="ri-btn ri-btn-outline">{tr("Check demo departures")}</a><a href="/packages" className="text-brand font-semibold underline">{tr("Explore more packages")}</a>
          <p className="text-xs text-muted leading-relaxed">{tr("Planning preview only. Holds are shared itinerary seat inventory, not tier-specific hotel inventory. Checkout is simulated; no real booking or charge.")}</p>
        </div>
      </aside>
    </div>
    <section id="route-map" className="ri-panel mt-8 mb-7 scroll-mt-24" aria-labelledby="route-map-heading"><p className="ri-eyebrow">{tr("The route")}</p><h2 id="route-map-heading" className="text-2xl font-bold mt-2">{locale==="te"?"మీ ప్రయాణ మార్గాన్ని మ్యాప్‌లో చూడండి":"Explore your journey on the map"}</h2><PackageRouteMap key={tour.slug} tour={tour}/></section>
    <RelatedTours tour={tour} tier={tier} travellers={quantity}/>
    <RecentlyViewedTrips currentSlug={tour.slug}/><div id="departures" className="mt-8 scroll-mt-24"><DepartureHolds slug={tour.slug} tier={tier} price={price} travellers={quantity} setTravellers={setQuantity} initialDeparture={initialDeparture}/></div>
    <div className="ri-package-mobile-book"><div><small>{tr("Estimated subtotal")} · <span lang="en">{tier}</span></small><strong>{estimate?money(estimate.subtotal):tr('Choose travellers')}</strong></div><a className="ri-btn ri-btn-primary" href="#departures">{tr("Choose dates")}</a></div>
  </main></>
}
