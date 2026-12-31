'use client'

import { useRef, useState } from 'react'
import type {TourTier} from '../../../../contracts/catalog'
import { TierDetailedPlan } from './TierDetailedPlan'
import { experienceSummary } from './routeHighlights'
import { ItineraryJourney } from './ItineraryJourney'
import { TierInclusions } from './TierInclusions'
import { RelatedTours } from './RelatedTours'
import { DepartureHolds } from './DepartureHolds'
import { WishlistHeart } from './Wishlist'
import { Header } from '@/components/Header'
import { TravelPhoto } from '@/components/TravelPhoto'
import { money, type Tour } from './tours'

export function PackageDetails({tour}:{tour:Tour}) {
  const dialog=useRef<HTMLDialogElement>(null)
  const [tier,setTier]=useState<TourTier>('Essential')
  const start=tier==='Essential'?'meetup':'door'
  const selected=tour.tiers?.[tier]
  return <><Header/><main id="main-content" tabIndex={-1} className="ri-shell ri-detail py-8 lg:py-10">
    <nav className="text-sm text-muted" aria-label="Breadcrumb"><a href="/">Home</a> <span aria-hidden="true"> / </span><a href="/packages" className="text-brand font-semibold">Tour packages</a> <span aria-hidden="true"> / </span> {tour.title}</nav>
    <section className="ri-page-lead ri-detail-lead"><p className="ri-eyebrow">{tour.region} · Demo itinerary</p><h1>{tour.title}</h1><p>{tour.days} days · Pickup in {tour.pickup} · {tour.operator_name}</p></section>
    <section className="grid lg:grid-cols-[1.25fr_1fr] gap-5 items-stretch mb-6">
      <div className="relative w-full min-w-0 aspect-[1.65] lg:aspect-[2] overflow-hidden rounded-[22px]"><TravelPhoto region={tour.region} destination={tour.destination} imageKey={tour.slug==="canal-stay"?"kerala-hero":tour.image_key} hero sizes="(max-width:760px) 92vw, 56vw"/><span className="ri-photo-chip">{tour.days} days · {tour.days-1} nights</span><WishlistHeart tour={tour}/></div>
      <div className="ri-panel"><p className="ri-eyebrow">The route</p><h2 className="mt-2 text-xl font-bold">Overview of your journey</h2><ol className="ri-route-track mt-4 flex flex-wrap items-center gap-2">{(tour.route_stops?.length?tour.route_stops:[tour.place]).map((stop,i)=><li key={i} className="ri-route-stop text-brand font-semibold text-sm px-3 py-2">{i+1}. {stop}</li>)}</ol><p className="mt-4 text-sm text-muted">Start: {tour.pickup} · End: {tour.end_city||tour.pickup}</p><div className="ri-detail-quickquote"><div><small>Per person estimate</small><strong>{money(selected?.price??tour.price)}</strong><span> · {tier}</span></div><a href="#travel-style" className="ri-btn ri-btn-primary">Choose your tier</a></div><a href="/photo-credits" className="text-xs text-muted block mt-2 underline">Photo credits</a></div>
    </section>
    {tour.tiers&&Object.keys(tour.tiers).length>0&&<section id="travel-style" className="ri-panel ri-tier-panel mb-6 scroll-mt-24">
      <h2 className="text-2xl font-bold">Choose your travel style</h2><p className="text-muted mt-2">One core route, three curated tiers. Compare facilities, inclusions and flexibility before choosing.</p>
      <fieldset className="grid md:grid-cols-3 gap-4 mt-5"><legend className="sr-only">Travel tier</legend>{(['Essential','Comfort','Luxury'] as TourTier[]).map(name=>{const offer=tour.tiers?.[name];return offer&&<label key={name} className={'ri-tier-choice cursor-pointer rounded-xl border p-4 '+(tier===name?'border-brand bg-brand/5':'border-ink/15')}><div className="flex items-center gap-2"><input type="radio" name="travel-tier" value={name} checked={tier===name} onChange={()=>setTier(name)} className="accent-brand"/><strong className="text-lg">{name}</strong></div><p className="mt-2 text-2xl font-bold text-brand">{money(offer.price)} <span className="text-xs font-normal">/ person</span></p><p className="text-sm font-semibold mt-2">{name==='Essential'?'Shared group · fixed meetup':'Private tier · door pickup/return'}</p><p className="mt-2 text-sm text-muted">{offer.stay}</p></label>})}</fieldset>
      <div className="ri-tier-table mt-5 overflow-x-auto rounded-xl border border-ink/10" tabIndex={0} aria-label="Scrollable tier comparison"><table className="min-w-[650px] w-full text-left text-sm [&_th]:p-3 [&_td]:p-3"><thead className="bg-canvas"><tr><th scope="col">Included features</th>{(['Essential','Comfort','Luxury'] as const).map(name=><th scope="col" key={name}>{name}</th>)}</tr></thead><tbody className="divide-y divide-ink/10">
      {(['Pickup & return','Private vehicle','Travel style','Core itinerary','Stay','Meals','Transport','Activities','Day pacing'] as const).map(label=><tr key={label}><th scope="row" className="font-semibold">{label}</th>{(['Essential','Comfort','Luxury'] as const).map(name=>{const offer=tour.tiers?.[name];const yes=(label==='Private vehicle'?name!=='Essential':true);const value=label==='Pickup & return'?(name==='Essential'?'Fixed common meetup':'Door-to-door; quote pending'):label==='Travel style'?(name==='Essential'?'Shared group':name==='Comfort'?'Private family / your group':'Premium private / your group'):label==='Private vehicle'||label==='Core itinerary'?(yes?'✓ Included':'✕ Not included'):label==='Stay'?offer?.stay:label==='Meals'?offer?.meals:label==='Transport'?offer?.transport:label==='Activities'?experienceSummary(tour,name):offer?.pace;return <td key={name} className="align-top text-muted">{value||'Not listed'}</td>})}</tr>)}
      </tbody></table></div><div className="flex flex-wrap items-center justify-between gap-3 mt-5"><p className="font-semibold">Selected: {tier}</p><button className="ri-btn ri-btn-primary" onClick={()=>dialog.current?.showModal()}>View detailed plan — {tier}</button></div>
    </section>}
    <dialog ref={dialog} aria-labelledby="detailed-plan-title" className="ri-plan-dialog m-auto w-[94vw] max-w-5xl max-h-[91dvh] overflow-auto rounded-2xl bg-canvas p-4 lg:p-7 text-ink backdrop:bg-ink/60"><form method="dialog" className="sticky top-0 z-10 flex items-center gap-3 justify-between p-3 bg-white rounded-xl mb-4"><h2 id="detailed-plan-title" className="font-bold text-lg">{tier} detailed plan</h2><button className="ri-btn ri-btn-outline">Close</button></form><TierDetailedPlan tour={tour} tier={tier}/></dialog>
    <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="space-y-7 min-w-0">
        <ItineraryJourney tour={tour} tier={tier}/>
        <TierInclusions tour={tour} tier={tier}/>

      </div>
      <aside className="ri-panel ri-booking-summary lg:sticky lg:top-24"><p className="ri-eyebrow">Plan this getaway</p><p className="mt-3 text-xs text-muted">Illustrative price from</p><p className="my-2"><strong className="text-4xl tracking-tight text-brand">{money(selected?.price??tour.price)}</strong><span className="text-sm text-muted"> / person</span></p>
        <p className="text-sm text-muted font-semibold mb-2">{tour.price_basis}</p><p className="text-sm text-muted">{start==='door'?'Package subtotal only. Additional door pickup/drop cost and timing require a separate route quote.':'Choose dates and group size for the fixed common meetup pickup and return.'} Review the estimated total before creating a demo booking.</p>
        <a href={`/customize?package=${tour.slug}&tier=${tier}&start=${start}`} className="ri-btn ri-btn-primary w-full mt-5">{start==='door'?'Request pickup estimate':'Choose dates & travelers'} ↗</a>
        <a href={`/customize?from=${tour.slug}`} className="ri-btn ri-btn-outline w-full mt-3">Customize your own trip separately</a>
        <div className="border-t border-ink/10 mt-3 pt-4 grid gap-3">
          <a href="#departures" className="ri-btn ri-btn-outline">Check demo departures</a><a href="/packages" className="text-brand font-semibold underline">Explore more packages</a>
          <p className="text-xs text-muted leading-relaxed">Planning preview only. Holds are shared itinerary seat inventory, not tier-specific hotel inventory. Checkout is simulated; no real booking or charge.</p>
        </div>
      </aside>
    </div>
    <RelatedTours tour={tour} tier={tier}/><div id="departures" className="mt-8 scroll-mt-24"><DepartureHolds slug={tour.slug} tier={tier}/></div>
  </main></>
}
