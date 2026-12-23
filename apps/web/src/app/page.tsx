'use client'

import { useRef, useState } from 'react'
import { Landscape } from '../components/Landscape'
import { destinations, findTours } from '../features/tours'

function Header({ browse }: { browse: () => void }) {
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const account = useRef<HTMLDialogElement>(null)
  return <header className="relative z-10 mx-auto flex max-w-7xl flex-wrap items-center justify-between px-5 py-5 lg:px-10"
    onKeyDown={event => {
      if (open && event.key === 'Escape') {
        setOpen(false)
        toggle.current?.focus()
      }
    }}>
    <span className="flex items-center gap-2 font-serif text-3xl font-bold tracking-tight">
      <svg width="38" height="36" viewBox="0 0 38 36" aria-hidden="true">
        <circle cx="23" cy="12" r="10" fill="#ed9255"/>
        <path d="M1 23Q11 1 21 19L28 14L37 23ZM2 27Q11 23 20 27T36 27M7 32Q13 29 20 32T32 32" fill="#106955" stroke="#106955" strokeWidth="2"/>
      </svg>Roam India
    </span>
    <button ref={toggle} aria-expanded={open} aria-controls="navigation" className="p-3 lg:hidden"
      onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button>
    <nav id="navigation" aria-label="Main" onClick={() => setOpen(false)}
      className={`${open ? 'flex' : 'hidden'} w-full flex-col text-sm font-semibold lg:flex lg:w-auto lg:flex-row lg:items-center lg:gap-7 [&>*]:p-3 [&>*]:text-left`}>
      <a href="#destinations">Destinations</a>
      <button onClick={browse}>Tour packages</button>
      <a href="#guide">How it works</a>
      <button className="rounded-full border border-teal-800" onClick={() => account.current?.showModal()}>Account · Preview</button>
    </nav>
    <dialog onClose={() => {
      if (toggle.current?.offsetWidth) toggle.current.focus()
    }} ref={account} aria-labelledby="account-title" className="m-auto max-w-xs rounded-2xl p-7 backdrop:bg-black/50">
      <h2 id="account-title" className="font-serif text-2xl">Account preview</h2>
      <p className="my-4">Explore demo tours as a guest. Sign-in and saved trips are unavailable.</p>
      <form method="dialog"><button className="rounded-lg bg-teal-900 px-5 py-3 text-white">Close</button></form>
    </dialog>
  </header>
}

const grid = 'mt-7 grid gap-6 md:grid-cols-3'

export default function Home() {
  const [input, setInput] = useState('')
  const [query, setQuery] = useState<string | null>(null)
  const results = useRef<HTMLHeadingElement>(null)
  const field = useRef<HTMLInputElement>(null)
  function search(value: string) {
    setInput(value.trim())
    setQuery(value.trim())
    requestAnimationFrame(() => {
      results.current?.focus()
      results.current?.scrollIntoView({ block: 'start' })
    })
  }
  const tours = findTours(query ?? '')
  return <div className="[&_button]:cursor-pointer [&_button:hover]:underline [&_a:hover]:underline [&_:focus-visible]:outline-3 [&_:focus-visible]:outline-offset-4 [&_:focus-visible]:outline-orange-600">
    <Header browse={() => search('')}/>
    <main>
      <section className="relative isolate mx-auto max-w-[1680px] overflow-hidden bg-teal-950 text-white">
        <div className="absolute inset-x-0 bottom-0 -z-20 h-[370px] md:h-full"><Landscape region="Kerala" hero/></div>
        <div className="absolute inset-0 -z-10 bg-linear-to-b from-teal-950 from-45% via-teal-950/60 via-60% to-transparent md:bg-linear-to-r md:from-0% md:via-teal-950/75 md:via-50% md:to-95% lg:via-40% lg:to-80%"/>
        <div className="mx-auto max-w-7xl px-5 pt-12 pb-64 md:py-20 lg:px-10 lg:py-24">
          <p className="flex items-center gap-3 text-xs font-bold tracking-[.22em] uppercase"><span className="h-px w-9 bg-orange-300"/>South India · Demo tours</p>
          <h1 className="my-5 font-serif text-5xl leading-[1.04] tracking-tight sm:text-6xl lg:text-7xl">Find your corner<br/>of <em className="text-orange-200">South India.</em></h1>
          <p className="max-w-md text-lg">Compare routes, stays and experiences in one place.</p>
          <form role="search" className="mt-8 flex max-w-xl flex-col md:max-w-md lg:max-w-xl gap-2 rounded-2xl bg-white p-2 text-teal-950 shadow-xl sm:flex-row"
            onSubmit={event => { event.preventDefault(); search(input) }}>
            <label className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2">
              <svg aria-hidden="true" width="24" height="26" viewBox="0 0 24 26" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 24Q3 15 3 10a9 9 0 1 1 18 0q0 5-9 14Z"/><circle cx="12" cy="10" r="3"/>
              </svg>
              <span className="min-w-0 flex-1 text-sm font-bold">Destination
                <input ref={field} type="search" value={input} onChange={event => setInput(event.target.value)}
                  className="block w-full text-base font-normal placeholder:text-slate-600" placeholder="Try Kerala or Hyderabad"/>
              </span>
            </label>
            <button className="rounded-xl bg-teal-800 px-7 py-4 font-semibold text-white hover:bg-teal-900">Search tours</button>
          </form>
        </div>
        <p className="absolute right-5 bottom-5 rounded-full bg-teal-950/80 px-4 py-2 text-xs">Alappuzha · Kerala</p>
      </section>
      <div className="mx-auto max-w-7xl space-y-16 px-5 py-16 lg:px-10">
        {query !== null && <section>
          <h2 ref={results} tabIndex={-1} className="scroll-mt-8 font-serif text-3xl wrap-anywhere">
            {query ? 'Demo tours for “' + query + '”' : 'All demo tours'}
          </h2>
          {tours.length ? <ul className={grid}>
            {tours.map(tour => <li key={tour.title} className="rounded-xl border border-teal-900/20 bg-white p-6">
              <p className="text-sm text-teal-800">{tour.region} · {tour.days} days</p>
              <h3 className="my-2 font-serif text-2xl">{tour.title}</h3>
              <p>Includes {tour.includes}.</p>
            </li>)}
          </ul> : <p className="mt-5">No matching tours. Try Kerala, Andhra Pradesh or Telangana.</p>}
          <button className="mt-4 py-3 font-semibold underline" onClick={() => field.current?.focus()}>Edit search</button>
          {query && <button className="ml-5 py-3 font-semibold underline" onClick={() => search('')}>Show all tours</button>}
        </section>}
        <section id="destinations" tabIndex={-1} className="scroll-mt-6">
          <h2 className="font-serif text-4xl tracking-tight">Explore by destination</h2>
          <div className={grid}>
            {destinations.map(({region, place}) => <button key={region} onClick={() => search(region)} className="text-left">
              <span className="relative block aspect-[1.69] overflow-hidden rounded-2xl"><Landscape region={region}/></span>
              <span className="mt-4 flex justify-between font-serif text-2xl">{region}<span aria-hidden="true">↗</span></span>
              <span className="text-sm text-teal-800">{place} · Demo tours</span>
            </button>)}
          </div>
        </section>
        <section id="guide" tabIndex={-1} className="scroll-mt-6 border-t border-teal-900/20 pt-12">
          <h2 className="font-serif text-4xl">How it works</h2>
          <ol className={grid}>
            {['Discover|Search by city or state, or leave the field blank to explore all tours.',
              'Compare|Check trip length, accommodation and included activities side by side.',
              'Plan|Pick a route and note the stops you want to make time for.'].map((step,index) => {
              const [title, detail] = step.split('|')
              return <li key={title}><h3 className="mb-2 text-lg font-bold text-teal-800">0{index+1} · {title}</h3>{detail}</li>
            })}
          </ol>
        </section>
      </div>
    </main>
    <footer className="bg-teal-950 px-5 py-10 text-sm text-white">
      <div className="mx-auto grid max-w-6xl gap-6 sm:grid-cols-3">
        <p><strong>About</strong><br/>Roam India is a local travel prototype.</p>
        <p><strong>Support</strong><br/>Customer support is unavailable in this demo.</p>
        <p><strong>Legal</strong><br/>Illustrative tours only. No bookings or payments.</p>
      </div>
    </footer>
  </div>
}
