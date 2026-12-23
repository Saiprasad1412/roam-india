'use client'

import { useRef, useState } from 'react'
import { Header } from '@/components/Header'
import { CompareTray, PackageCard } from '@/components/PackageCard'
import { defaults, filters, listTours, type Criteria, type Tour } from './tours'

const control = 'mt-1 block w-full min-w-0 rounded-lg border border-ink/20 bg-white px-3 py-3 text-base font-normal'

export function PackageBrowser({ initial }: { initial: Criteria }) {
  const [criteria, setCriteria] = useState(initial)
  const [selected, setSelected] = useState<Tour[]>([])
  const field = useRef<HTMLInputElement>(null)
  const count = useRef<HTMLHeadingElement>(null)
  const matches = listTours(criteria)

  function update(next: Criteria) {
    setCriteria(next)
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries(next)) if (value) params.set(key, value)
    window.history.replaceState(null, '', params.size ? '?' + params : window.location.pathname)
  }

  function remove(id: string) {
    setSelected(current => current.filter(t => t.id !== id))
    const checkbox = document.getElementById('compare-' + id)
    if (checkbox) checkbox.focus()
    else count.current?.focus()
  }

  return <div className="[&_button]:cursor-pointer [&_a:hover]:underline [&_:focus]:scroll-mb-40">
    <Header/>
    <main className="mx-auto max-w-7xl px-5 pt-5 pb-16 lg:px-10">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <a href="/" className="text-brand">Home</a> <span aria-hidden="true" className="mx-2">/</span> Tour packages
      </nav>
      <h1 className="mt-7 text-4xl font-semibold tracking-tight sm:text-5xl">South India tours</h1>
      <p className="mt-3 max-w-2xl text-muted">
        <strong className="text-brand">Demo packages.</strong> Sample prices in INR per person exclude taxes and travel to pickup. Availability is unconfirmed.
      </p>
      <form role="search" onSubmit={event => { event.preventDefault(); count.current?.focus() }}
        className="mt-8 grid grid-cols-2 gap-4 border-y border-ink/15 py-5 text-sm font-semibold lg:grid-cols-[1.6fr_repeat(4,1fr)]">
        <label className="col-span-2 lg:col-span-1">Search packages
          <input ref={field} type="search" className={control} placeholder="Place, pickup city or tour"
            value={criteria.q} onChange={event => update({ ...criteria, q: event.target.value })}/>
        </label>
        {(Object.keys(filters) as (keyof typeof filters)[]).map(key =>
          <label key={key} className="min-w-0">{filters[key].label}
            <select className={control} value={criteria[key]} onChange={event => update({ ...criteria, [key]: event.target.value })}>
              <option value="">{key === 'sort' ? 'Featured' : 'Any'}</option>
              {filters[key].options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>)}
      </form>
      <div className="my-5 flex items-center justify-between gap-3">
        <h2 ref={count} tabIndex={-1} role="status" className="font-semibold">
          {matches.length} {matches.length === 1 ? 'package' : 'packages'}
        </h2>
        <button className="py-3 text-sm font-semibold text-brand underline underline-offset-4"
          onClick={() => { update(defaults); field.current?.focus() }}>Clear filters</button>
      </div>
      {matches.length ? <div className="grid items-start gap-6 md:grid-cols-2 lg:grid-cols-3">
        {matches.map(tour => {
          const checked = selected.some(t => t.id === tour.id)
          return <PackageCard key={tour.id} tour={tour} checked={checked} full={selected.length === 2}
            toggle={() => checked ? remove(tour.id) : setSelected([...selected, tour])}/>
        })}
      </div> : <div className="py-10 text-center">
        <h2 className="text-2xl font-semibold">No matching packages</h2>
        <p className="mt-2 text-muted">Try a broader search or clear the filters to see all six demo tours.</p>
      </div>}
    </main>
    <CompareTray selected={selected} remove={remove}/>
  </div>
}
