'use client'

import { useEffect, useRef, useState } from 'react'
import { Header } from '@/components/Header'
import { money } from '@/features/tours'
import type { Destination } from '../../../../../contracts/catalog'
import type { Plan } from '../../../../../contracts/planner'

const field='mt-2 block w-full min-w-0 rounded-lg border border-ink/20 bg-white p-3 font-normal'
const indiaDate=(offset:number)=>new Date(Date.now()+330*60000+offset*86400000).toISOString().slice(0,10)

export default function Planner() {
  const [places,setPlaces]=useState<Destination[]>([])
  const [failed,setFailed]=useState(false)
  const [attempt,retry]=useState(0)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [plan,setPlan]=useState<Plan>()
  const heading=useRef<HTMLHeadingElement>(null)
  useEffect(()=>{
    const controller=new AbortController()
    const {signal}=controller
    setFailed(false)
    fetch('/api/destinations?limit=24',{signal,cache:'no-store',credentials:'omit'})
      .then(async r=>{
        if (!r.ok) throw Error()
        const data=await r.json()
        if (!signal.aborted) setPlaces(data.items)
      }).catch(()=>{if (!signal.aborted) setFailed(true)})
    return ()=>controller.abort()
  },[attempt])
  useEffect(()=>{if (plan) heading.current?.focus()},[plan])

  async function search(form:HTMLFormElement) {
    if (busy) return
    const query=new URLSearchParams()
    new FormData(form).forEach((value,key)=>query.set(key,String(value)))
    setBusy(true)
    setError('')
    setPlan(undefined)
    try {
      const response=await fetch('/api/planner?'+query,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(10000)})
      if (!response.ok) {
        setError(response.status===400?'Check your inputs and choose a future date within 365 days in India.':
          response.status===429?'Too many searches. Please wait one minute.':'Planner unavailable. Try again.')
        return
      }
      setPlan(await response.json())
    } catch {setError('Unable to load matches. Try again.')}
    finally {setBusy(false)}
  }

  return <><Header/><main className="mx-auto max-w-4xl px-5 py-10">
    <a className="text-brand underline" href="/destinations">Destinations</a>
    <a className="ml-5 inline-block text-brand underline" href="/emi">Plan savings</a>
    <h1 className="mt-6 text-4xl font-semibold">Trip planner</h1>
    <p className="my-4 font-semibold text-brand">Local rules preview · No AI</p>
    <p>Find up to three published demo packages for your exact trip length, lowest group price first.
      Your budget covers the package only. Taxes and travel to pickup are extra.</p>
    <form className="my-7 border-y border-ink/15 py-6" onChange={()=>{setPlan(undefined);setError('')}}
      onSubmit={e=>{e.preventDefault();void search(e.currentTarget)}}>
      <fieldset disabled={busy} className="grid min-w-0 gap-5 font-semibold sm:grid-cols-2">
        <label>Destination<select name="destination" className={field}>
          <option value="">Any destination</option>
          {places.map(place=><option key={place.slug} value={place.slug}>{place.place}, {place.region}</option>)}
        </select></label>
        <label className="min-w-0">Start date in India (optional)
          <input type="date" name="date" className={field} onFocus={e=>{
            e.currentTarget.min=indiaDate(1)
            e.currentTarget.max=indiaDate(365)
          }}/></label>
        <label>Exact days (1–30)<input className={field} name="days" type="number" min={1} max={30} defaultValue={3} required/></label>
        <label>Travellers (1–12)<input className={field} name="travelers" type="number" min={1} max={12} defaultValue={2} required/></label>
        <label>Group budget in INR<input className={field} name="budget" type="number" min={1} max={999999999} required placeholder="Whole rupees"/></label>
        <button className="self-end rounded-lg bg-brand px-5 py-3 text-white disabled:opacity-50">Find matching tours</button>
      </fieldset>
      <p className="mt-4 text-sm text-muted">A date checks fictional departures and remaining demo seats for your group. Leave it blank to skip this check. No live availability or reservations.</p>
      {failed && <p role="alert">Destination options unavailable. <button type="button" className="underline" onClick={()=>retry(n=>n+1)}>Retry options</button></p>}
    </form>
    {busy && <p role="status">Checking the local catalogue…</p>}
    {error && <p role="alert">{error}</p>}
    {plan && <section>
      <h2 tabIndex={-1} ref={heading} className="text-2xl font-semibold">{plan.matches.length?'Matching demo tours':'No matching demo tours'}</h2>
      {!plan.matches.length && <p>Try a different duration, budget or destination, or leave the date blank.</p>}
      {plan.matches.map(tour=><article key={tour.slug} className="border-b border-ink/15 py-6">
        <h3 className="text-xl font-semibold"><a className="text-brand underline" href={'/packages/'+tour.slug}>{tour.title}</a></h3>
        <p className="mt-2">{tour.place} · {tour.days} days · Pickup in {tour.pickup}</p>
        <p>{money(tour.price)} × {plan.preferences.travelers} = <strong>{money(tour.total)}</strong> within your {money(plan.preferences.budget)} group budget.</p>
        <p>{plan.preferences.date?'Demo seats matched at search time for '+plan.preferences.date+' IST.':'Departure dates and seats were not checked.'}</p>
        <p className="text-sm text-muted">Excluded · {tour.exclusions}</p>
      </article>)}
    </section>}
  </main></>
}
