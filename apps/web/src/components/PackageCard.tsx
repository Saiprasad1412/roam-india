import { WishlistHeart } from '@/features/Wishlist'
import { money, type Tour } from '@/features/tours'
import { TravelPhoto } from './TravelPhoto'

const facts = [
  ['Stay', 'stay'], ['Meals', 'meals'], ['Local transport', 'transport'], ['Guide', 'guide'],
] as const


export function PackageCard({ tour }: {
  tour: Tour
}) {
  return <article className="ri-listing-card">
    <div className="ri-listing-image relative"><a href={`/packages/${tour.slug}`} aria-label={`View ${tour.title}`} className="relative block aspect-[1.75] overflow-hidden">
      <TravelPhoto region={tour.region} destination={tour.destination} imageKey={tour.slug==="canal-stay"?"kerala-hero":tour.image_key}/>
      <span className="absolute bottom-3 left-4 rounded bg-ink/90 px-3 py-1 text-sm font-medium text-white">
        {tour.days} days · {tour.days - 1} {tour.days === 2 ? 'night' : 'nights'}
      </span>
    </a><WishlistHeart tour={tour}/></div>
    <div className="ri-result-content flex flex-1 flex-col p-5">
      <p className="ri-eyebrow">{tour.region}</p>
      <h2 className="mt-2 text-xl font-semibold tracking-tight"><a href={`/packages/${tour.slug}`} className="hover:underline">{tour.title}</a></h2>
      <p className="mt-1 text-sm text-muted">{tour.route_stops?.length ? tour.route_stops.join(" → ") : tour.place}</p><p className="mt-1 text-sm text-muted">Starts: {tour.pickup}{tour.end_city ? " · Ends: "+tour.end_city : ""}</p>
      <p className="ri-result-price my-4"><span className="block text-xs text-muted">From</span><strong className="text-2xl text-brand tracking-tight">{money(tour.price)}</strong> <span className="text-sm text-muted">/ person</span></p>
      <a href={`/packages/${tour.slug}`} className="ri-btn ri-btn-primary mb-3 w-full" aria-label={`View details for ${tour.title}`}>View details →</a>
      <details className="mt-auto border-t border-ink/10 text-sm">
        <summary className="cursor-pointer py-3 font-semibold text-brand">Inclusions &amp; exclusions</summary>
        <p>Includes {tour.includes}.</p>
        <dl className="my-3 space-y-1">
          {facts.map(([label, key]) => <div key={key} className="flex justify-between gap-3">
            <dt>{label}</dt><dd className="text-right font-medium">{tour[key]}</dd>
          </div>)}
        </dl>
        <p className="mb-3 text-xs text-muted">See package detail for the full pricing basis and terms.</p>
      </details>
    </div>
  </article>
}
