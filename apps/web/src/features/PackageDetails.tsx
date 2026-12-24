'use client'
import { DepartureHolds } from './DepartureHolds'

import { SaveButton } from './Wishlist'
import { Header } from '@/components/Header'
import { TravelPhoto } from '@/components/TravelPhoto'
import { money, type Tour } from './tours'

export function PackageDetails({tour}:{tour:Tour}) {
  return <>
    <Header/>
    <main className="mx-auto max-w-6xl px-5 py-8">
      <a href="/packages" className="text-brand underline">← All tour packages</a>
      <div className="mt-7 grid items-start gap-8 md:grid-cols-2">
        <div className="relative aspect-[1.35] overflow-hidden rounded-xl">
          <TravelPhoto region={tour.region}/>
        </div>
        <section>
          <p className="font-semibold text-brand">Demo package · {tour.region}</p>
          <h1 className="my-3 text-4xl font-semibold tracking-tight">{tour.title}</h1>
          <p>{tour.days} days · Pickup in {tour.pickup}</p>
          <p className="my-5"><strong className="text-2xl">{money(tour.price)}</strong> INR per person</p>
          <SaveButton tour={tour}/>
          <p>Includes {tour.includes}.</p>
          <dl className="my-5 divide-y divide-ink/15">
            {[['Stay',tour.stay],['Meals',tour.meals],['Local transport',tour.transport],
              ['Guide',tour.guide],['Excluded',tour.exclusions],['Operator',tour.operator_name]].map(([label,value]) =>
              <div className="grid grid-cols-[2fr_3fr] gap-3 py-3" key={label}>
                <dt className="font-semibold">{label}</dt><dd>{value}</dd>
              </div>)}
          </dl>
          <p className="text-sm text-muted">Illustrative price only. Availability is unconfirmed and booking is unavailable.</p>
          <a href={`/customize?package=${tour.slug}`} className="mt-5 inline-block rounded-lg bg-brand px-5 py-3 font-semibold text-white">Customize this trip</a>
        </section>
      </div>
      <DepartureHolds slug={tour.slug}/>
    </main>
  </>
}
