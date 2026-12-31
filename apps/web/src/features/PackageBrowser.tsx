'use client'

import { useEffect, useRef, useState } from 'react'
import { Header } from '@/components/Header'
import { PackageCard } from '@/components/PackageCard'
import { defaults, filters, type CatalogPage, type Criteria, type Tour } from './tours'

const control = 'mt-2 block w-full min-w-0 rounded-xl border border-ink/20 bg-canvas px-3 py-3 text-base font-normal'

export function PackageBrowser({ initial }: { initial: Criteria }) {
  const [criteria, setCriteria] = useState(initial)
  const field = useRef<HTMLInputElement>(null)
  const count = useRef<HTMLHeadingElement>(null)
  const [page,setPage] = useState(1)
  const [retry,setRetry] = useState(0)
  const [result,setResult] = useState<CatalogPage>()
  const [error,setError] = useState('')
  const matches = result?.items ?? []

  useEffect(() => {
    const controller = new AbortController()
    const {signal} = controller
    const params = new URLSearchParams({...criteria,page:String(page),view:'cards'})
    const timer = setTimeout(async () => {
      try {
        const response = await fetch('/api/packages?' + params,{signal,cache:'no-store'})
        if (!response.ok) {
          if (!signal.aborted) setError(response.status === 400 ? 'Check your filters and search length.' : 'Catalogue unavailable.')
          return
        }
        const data: CatalogPage = await response.json()
        if (!signal.aborted) setResult(data)
      } catch { if (!signal.aborted) setError('Could not load packages.') }
    },180)
    return () => { clearTimeout(timer); controller.abort() }
  },[criteria,page,retry])

  function load(nextPage:number) {
    setError('')
    setResult(undefined)
    setPage(nextPage)
    setRetry(value => value+1)
  }

  function update(next: Criteria) {
    load(1)
    setCriteria(next)
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries(next)) if (value) params.set(key, value)
    window.history.replaceState(null, '', params.size ? '?' + params : window.location.pathname)
  }


  return <div className="[&_button]:cursor-pointer [&_a:hover]:underline [&_:focus]:scroll-mb-40">
    <Header/>
    <main id="main-content" tabIndex={-1} className="ri-workflow ri-results mx-auto max-w-7xl px-5 pt-5 pb-16 lg:px-10">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <a href="/" className="text-brand">Home</a> <span aria-hidden="true" className="mx-2">/</span> Tour packages
      </nav>
      <section className="ri-page-lead"><p className="ri-eyebrow">Find your next adventure</p><h1>Explore South India tours</h1><p>Explore routes, prices and inclusions. Find the getaway that suits your budget and pace. <strong>Demo catalogue · no real reservations.</strong></p></section>
      {criteria.destination && <button className="mt-4 text-brand underline wrap-anywhere"
        onClick={()=>update({...criteria,destination:''})}>Remove destination filter · {criteria.destination}</button>}
      <form role="search" onSubmit={event => { event.preventDefault(); count.current?.focus() }}
        className="ri-panel ri-results-filter mt-2 grid grid-cols-2 gap-4 text-sm font-semibold lg:grid-cols-[1.55fr_repeat(4,1fr)]">
        <label className="col-span-2 lg:col-span-1">Search packages
          <input ref={field} type="search" maxLength={100} className={control} placeholder="Place, pickup city or tour"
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
      <div className="my-4 flex flex-wrap items-center justify-between gap-3">
        <h2 ref={count} tabIndex={-1} role="status" className="font-semibold text-lg">
          {error || (result ? result.total + (result.total === 1 ? ' package' : ' packages') : 'Loading packages…')}
        </h2>
        <button className="ri-btn ri-btn-outline"
          onClick={() => { update(defaults); field.current?.focus() }}>Clear filters</button>
      </div>
      {error && <div className="ri-empty"><p role="alert">{error} Please try again.</p><button className="ri-btn ri-btn-outline" onClick={() => load(page)}>Retry</button></div>}
      {!result&&!error&&<div className="ri-loading" aria-hidden="true">Finding packages…</div>}
      {result && (matches.length ? <div className="grid items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3">
        {matches.map(tour => <PackageCard key={tour.id} tour={tour}/>)}
      </div> : <div className="ri-empty py-10 text-center">
        <h2 className="text-2xl font-semibold">No matching packages</h2>
        <p className="mt-2 text-muted">Try a broader search or clear the filters to see all demo tours.</p><button onClick={()=>{update(defaults);field.current?.focus()}} className="ri-btn ri-btn-outline mt-4">Show all tours</button>
      </div>)}
      {result && (page>1 || result.total>result.limit) && <nav aria-label="Package pages" className="mt-8 flex justify-center gap-5">
        <button disabled={page===1} className="disabled:opacity-50" onClick={() => { load(page-1); count.current?.focus() }}>Previous</button>
        Page {page}
        <button disabled={page*result.limit>=result.total} className="disabled:opacity-50" onClick={() => { load(page+1); count.current?.focus() }}>Next</button>
      </nav>}
    </main>
  </div>
}
