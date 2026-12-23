'use client'

import { Header } from '../components/Header'
import { TravelPhoto } from '../components/TravelPhoto'
import { brand } from '../lib/brand'
import { DestinationGrid } from '../features/DestinationGrid'

const grid = 'mt-7 grid gap-6 md:grid-cols-3'

export default function Home() {
  return <div className="[&_button]:cursor-pointer [&_a:hover]:underline">
    <Header/>
    <main>
      <section className="mx-auto grid max-w-7xl items-center gap-8 px-5 pt-5 lg:grid-cols-[.9fr_1.1fr] lg:gap-12 lg:px-10">
        <div className="lg:py-12">
          <p className="flex items-center gap-3 text-xs font-bold tracking-[.18em] text-brand uppercase">
            <span className="h-0.5 w-8 bg-accent"/>South India · Demo tours
          </p>
          <h1 className="my-5 text-[clamp(2.6rem,5.3vw,4.4rem)] leading-[1.03] font-semibold tracking-[-.055em]">
            Find your next<br/><span className="text-brand">getaway.</span>
          </h1>
          <p className="max-w-sm text-lg leading-relaxed text-muted">{brand.tagline}</p>
          <form role="search" className="mt-8 flex flex-col gap-2 rounded-xl border border-ink/15 bg-white p-2 shadow-[0_10px_30px_-14px_rgba(16,54,51,.25)] sm:flex-row"
            action="/packages" method="get">
            <label className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2">
              <svg aria-hidden="true" width="24" height="26" viewBox="0 0 24 26" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 24Q3 15 3 10a9 9 0 1 1 18 0q0 5-9 14Z"/><circle cx="12" cy="10" r="3"/>
              </svg>
              <span className="min-w-0 flex-1 text-sm font-bold">Destination
                <input name="q" type="search" maxLength={100}
                  className="block w-full text-base font-normal placeholder:text-slate-600" placeholder="Try Kerala or Hyderabad"/>
              </span>
            </label>
            <button className="rounded-lg bg-brand px-6 py-4 font-semibold text-white transition-colors hover:bg-ink">Search tours</button>
          </form>
        </div>
        <figure className="relative aspect-[1.6] overflow-hidden rounded-2xl lg:aspect-auto lg:h-full lg:min-h-[460px]">
          <TravelPhoto region="Kerala" hero/>
          <figcaption className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/80 to-transparent px-6 pt-14 pb-5 text-sm font-medium text-white">
            Kerala backwaters
          </figcaption>
        </figure>
      </section>
      <div className="mx-auto max-w-7xl space-y-16 px-5 py-14 lg:space-y-20 lg:py-20 lg:px-10">
        <section id="destinations" tabIndex={-1} className="scroll-mt-6">
          <h2 className="text-3xl font-semibold lg:text-4xl tracking-tight">Explore by destination</h2>
          <DestinationGrid preview/>
        </section>
        <section id="guide" tabIndex={-1} className="scroll-mt-6 border-t border-ink/15 pt-12">
          <h2 className="text-3xl font-semibold lg:text-4xl">How it works</h2>
          <ol className={grid}>
            {[
              ['Discover', 'Enter a city or state, or search with the field empty to see every tour.'],
              ['Compare', 'Check the number of days, stays and activities included in each trip.'],
              ['Plan', 'Choose a route that fits your dates and the stops you want to make.'],
            ].map(([title, detail], index) =>
              <li key={title} className="flex gap-4">
                <span aria-hidden="true" className="pt-1 text-sm font-bold text-brand">0{index + 1}</span>
                <div>
                  <h3 className="mb-2 text-lg font-semibold">{title}</h3>
                  <p className="leading-relaxed text-muted">{detail}</p>
                </div>
              </li>
            )}
          </ol>
        </section>
      </div>
    </main>
    <footer className="bg-ink px-5 py-12 text-sm leading-7 text-white">
      <div className="mx-auto grid max-w-7xl gap-8 lg:px-10 sm:grid-cols-3">
        <p><strong>About</strong><br/>{brand.name} is a local travel prototype.</p>
        <p><strong>Support</strong><br/><a href="/support" className="underline">Open a local demo support request.</a> No external agent is contacted.</p>
        <p><strong>Legal</strong><br/>Illustrative tours and simulated bookings only. No real reservations or payments.</p>
      </div>
      <details className="mx-auto mt-8 max-w-7xl border-t border-white/20 pt-4 text-xs text-white/80 lg:px-10">
        <summary className="cursor-pointer font-semibold">Photo credits</summary>
        <ul className="mt-3 space-y-1">
          <li>Kerala hero: <a className="underline" href="https://unsplash.com/photos/houseboat-on-palm-lined-kerala-backwaters-GfSRwUeGcc0">Jayanth Muppaneni</a>; Kerala card: <a className="underline" href="https://unsplash.com/photos/brown-wooden-boat-on-body-of-water-near-green-palm-trees-during-daytime-rv5ddI1WyCw">Dileep M</a> on <a className="underline" href="https://unsplash.com/license">Unsplash</a>.</li>
          <li>Araku: <a className="underline" href="https://commons.wikimedia.org/wiki/File:Beautiful_Eastern_Ghats_02.jpg">Drashokk (Dr. Ashok Kolluru)</a>; Hyderabad: <a className="underline" href="https://commons.wikimedia.org/wiki/File:Charminar_picture.jpg">MusthafaJ</a>, Wikimedia Commons, <a className="underline" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Both resized, converted to WebP and cropped for display.</li>
        </ul>
      </details>
    </footer>
  </div>
}
