'use client'
import {useLocale} from '@/lib/locale'
import {discoveryText} from '@/features/discoveryLocale'
import {ShareTripButton} from './ShareTripButton'
import { WishlistHeart } from '@/features/Wishlist'
import { money, type Tour } from '@/features/tours'
import { TravelPhoto } from './TravelPhoto'
import {departureDate} from '@/features/departureSchedule'

const facts = [
  ['Stay', 'stay'], ['Meals', 'meals'], ['Local transport', 'transport'], ['Guide', 'guide'],
] as const


export function PackageCard({ tour, dateFiltered=false }: {
  tour: Tour
  dateFiltered?:boolean
}) {
 const {locale,t}=useLocale();const tx=(english:string)=>discoveryText(locale,english)
  return <article lang={locale} className="ri-listing-card">
    <div className="ri-listing-image relative"><a href={`/packages/${tour.slug}`} aria-label={`View ${tour.title}`} className="relative block aspect-[1.75] overflow-hidden">
      <TravelPhoto region={tour.region} destination={tour.destination} imageKey={tour.slug==="canal-stay"?"kerala-hero":tour.image_key}/>
      <span className="absolute bottom-3 left-4 rounded bg-ink/90 px-3 py-1 text-sm font-medium text-white">
        {tour.days} {tx("days")} · {tour.days - 1} {tx(tour.days===2?'night':'nights')}
      </span>
    </a><span lang="en"><WishlistHeart tour={tour}/></span></div>
    <div className="ri-result-content flex flex-1 flex-col p-5">
      <p className="ri-eyebrow">{tx(tour.region)}</p>
      <h2 lang="en" className="mt-2 text-xl font-semibold tracking-tight"><a href={`/packages/${tour.slug}`} className="hover:underline">{tour.title}</a></h2>
      <p lang="en" className="mt-1 text-sm text-muted">{tour.route_stops?.length ? tour.route_stops.join(" → ") : tour.place}</p><p className="mt-1 text-sm text-muted">{tx("Starts:")} {tour.pickup}{tour.end_city?<> • {t("Ends:","ముగింపు:")} <span lang="en">{tour.end_city}</span></>:null}</p>
      <div className="my-3 rounded-lg border border-ink/10 bg-canvas px-3 py-2 text-xs">
        {tour.next_departure?<><p className="font-semibold text-brand">{tx(dateFiltered?'Matching demo departure':'Next open demo departure')}</p><p className="mt-1 font-medium"><span lang="en">{departureDate(tour.next_departure.date).full}</span> • {tour.next_departure.remaining} {t("demo seats open","డెమో సీట్లు అందుబాటులో ఉన్నాయి")}</p><a className="mt-1 inline-block text-brand underline underline-offset-2" href={'/packages/'+tour.slug+'?tier=Essential&travelers=1&departure='+tour.next_departure.id+'#departures'}>{tx("Check demo seats")} →</a></>:<p className="text-muted">{tx(tour.next_departure===null?'No open ordinary demo date currently listed.':'Check departure dates in the itinerary.')}</p>}
        <p className="mt-1 text-muted">{tx("Shared itinerary seats only; no actual availability or private-transfer confirmation.")}</p>
      </div>
      <dl className="grid gap-1.5 text-xs mb-2">{facts.filter(([label])=>label!=='Guide').map(([label,key])=><div key={key} className="grid grid-cols-[84px_minmax(0,1fr)] gap-2"><dt className="font-semibold">{tx(label)}</dt><dd className="text-muted break-words" lang="en">{tour[key]}</dd></div>)}</dl>
      <p className="ri-result-price my-4"><span className="block text-xs text-muted">{tx("From")}</span><strong className="text-2xl text-brand tracking-tight">{money(tour.price)}</strong> <span className="text-sm text-muted">{tx("/ person")}</span></p>
      <a href={`/packages/${tour.slug}`} className="ri-btn ri-btn-primary mb-3 w-full" aria-label={`View details for ${tour.title}`}>{tx("View itinerary")} →</a>
      <details className="mt-auto border-t border-ink/10 text-sm">
        <summary className="cursor-pointer py-3 font-semibold text-brand">{t("Inclusions & exclusions","చేర్చినవి, చేర్చనివి")}</summary>
        <p>{tx("Includes")} {tour.includes}.</p>
        <dl className="my-3 space-y-1">
          {facts.map(([label, key]) => <div key={key} className="flex justify-between gap-3">
            <dt>{tx(label)}</dt><dd className="text-right font-medium" lang="en">{tour[key]}</dd>
          </div>)}
        </dl>
        <p className="mb-3 text-xs text-muted">{tx("See package detail for the full pricing basis and terms.")}</p><div className="flex flex-wrap items-start justify-between gap-2"><div lang="en"><ShareTripButton slug={tour.slug} title={tour.title}/></div><a className="inline-flex min-h-11 items-center text-brand underline" href="/terms#cancellation">{tx("Cancellation policy")}</a></div>
      </details>
    </div>
  </article>
}
