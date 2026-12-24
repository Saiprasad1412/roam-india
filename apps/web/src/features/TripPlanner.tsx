'use client'

import { useEffect, useState } from 'react'
import { Header } from '@/components/Header'
import type { PlanInput, Trip } from '../../../../contracts/trips'
import { money } from './tours'

const endpoint = '/api/auth/trips'
const field = 'mt-1 block w-full min-w-0 rounded-lg border border-ink/25 bg-white p-3'
const button = 'cursor-pointer rounded-lg bg-brand px-5 py-3 font-semibold text-white disabled:opacity-60'
const blank:PlanInput = {destination:'',slug:null,date:'',travelers:1,stay:'Flexible',meals:'Flexible',transport:'Flexible'}
const options = {
  stay:['Hotel','Homestay','Lodge'],
  meals:['Vegetarian','Vegan','Non-vegetarian'],
  transport:['Shared','Private','Self-arranged'],
}

function signIn() {
  location.replace('/login?returnTo='+encodeURIComponent(location.pathname+location.search))
}

function TripSummary({trip,busy,remove}:{trip:Trip,busy:boolean,remove:()=>void}) {
  return <article className="border-t border-ink/20 py-6">
    <h2 className="text-xl font-semibold wrap-anywhere">{trip.destination} · {trip.date} IST</h2>
    {trip.slug && <a className="text-brand underline" href={'/packages/'+trip.slug}>{trip.title}</a>}
    <p className="my-2">Travelers: {trip.travelers} · Stay: {trip.stay} · Meals: {trip.meals} · Transport: {trip.transport}</p>
    {trip.notes && <p className="mb-3 whitespace-pre-wrap wrap-anywhere">{trip.notes}</p>}
    {trip.estimate !== null && trip.price !== null ? <>
      <p className="font-semibold">Demo estimate: {money(trip.price)} × {trip.travelers} = {money(trip.estimate)} INR</p>
      <p className="text-sm text-muted">Current package price only. Excludes taxes, travel to pickup, extras and preference changes.</p>
    </> : <p>No estimate available without a public package.</p>}
    <div className="mt-4 flex flex-wrap gap-6">
      {trip.slug && trip.date > new Date(Date.now()+330*60000).toISOString().slice(0,10) &&
        <a className="font-semibold text-brand underline" href={'/checkout?draft='+trip.id}>Review demo checkout</a>}
      <a className="font-semibold text-brand underline" href={'/customize?id='+trip.id}>Edit draft</a>
      <button className="cursor-pointer underline" disabled={busy} onClick={()=>{
        if (window.confirm('Permanently delete this trip draft? This cannot be undone.')) remove()
      }}>Delete draft</button>
    </div>
  </article>
}

export function TripPlanner({editing=false}:{editing?:boolean}) {
  const [trips,setTrips] = useState<Trip[]>()
  const [source,setSource] = useState({slug: null as string|null,title:'',destination:''})
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  const [retry,setRetry] = useState(0)
  const [notice,setNotice] = useState('')
  const current = editing ? trips?.[0] : undefined

  useEffect(()=>{
    const controller = new AbortController()
    const {signal} = controller
    async function load() {
      setError('')
      try {
        const params = new URLSearchParams(location.search)
        const id = editing && params.get('id')
        const slug = editing && !id && params.get('package')
        const response = await fetch(editing && !id ? '/api/auth/me' : endpoint+(id?'?id='+encodeURIComponent(id):''),{signal,cache:'no-store'})
        if (response.status===401) return signIn()
        if (!response.ok) throw new Error()
        const data:Trip[] = editing && !id ? [] : await response.json()
        if (slug) {
          if (!/^[a-z0-9-]{1,80}$/.test(slug)) throw new Error()
          const pkg = await fetch('/api/packages/'+slug,{signal,cache:'no-store'})
          if (!pkg.ok) throw new Error()
          const tour = await pkg.json()
          setSource({slug,title:tour.title,destination:tour.place})
        } else if (editing && data[0]) {
          const trip = data[0]
          setSource({slug:trip.slug,title:trip.title || '',destination:trip.destination})
        }
        if (!signal.aborted) setTrips(data)
      } catch { if (!signal.aborted) setError('The draft, package or planning service is unavailable.') }
    }
    void load()
    return ()=>controller.abort()
  },[editing,retry])

  async function write(id:string|undefined,plan?:PlanInput) {
    if (busy) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const response = await fetch(endpoint+(id?'?id='+encodeURIComponent(id):''),{
        method:'POST',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},
        body:JSON.stringify({action:plan ? id?'update':'create' : 'delete',plan}),
      })
      if (response.status===401) return signIn()
      if (!response.ok) {
        setError(response.status===400 ? 'Check your destination, future date and preferences.' :
          response.status===404 ? 'Draft or package unavailable. Try a custom destination.' : 'Could not update your trips. Please retry.')
        return
      }
      if (plan) { location.replace('/trips'); return }
      setTrips(items=>items?.filter(t=>t.id!==id))
      setNotice('Draft deleted.')
    } catch { setError('Update could not be confirmed. Check My trips before retrying.') }
    finally { setBusy(false) }
  }

  return <>
    <Header/>
    <main className="mx-auto max-w-3xl px-5 py-10">
      <nav className="flex flex-wrap gap-5 text-brand underline">
        <a href="/account">Account</a>
        <a href="/emi">Plan savings</a><a href="/holds">Demo holds</a><a href="/bookings">Demo bookings</a>
        {editing ? <a href="/trips">My trips</a> : <a href="/customize">Customize trip</a>}
        <a href="/packages">Browse packages</a>
      </nav>
      <h1 className="mt-7 text-3xl font-semibold">{editing ? current ? 'Edit trip draft' : 'Customize trip' : 'My trips'}</h1>
      <p className="my-5 text-muted">Local planning only. No availability check, reservation or charge.</p>
      <p role="status">{busy ? editing ? 'Saving…' : 'Deleting…' : notice}</p>
      {error && <p role="alert" className="my-4">{error} {!trips &&
        <button className="underline" onClick={()=>setRetry(retry+1)}>Retry</button>}</p>}
      {!trips && !error && <p role="status">Loading…</p>}
      {trips && !editing && (trips.length ? trips.map(trip=>
        <TripSummary key={trip.id} trip={trip} busy={busy} remove={()=>write(trip.id)}/>)
        : <p>No trip drafts yet. Customize a package or start with your own destination.</p>)}
      {editing && trips && <form className="grid gap-5" onSubmit={event=>{
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const text = (key:string)=>String(data.get(key) || '').trim()
        void write(current?.id,{destination:text('destination'),slug:source.slug,date:text('date'),
          travelers:Number(text('travelers')),stay:text('stay'),meals:text('meals'),transport:text('transport'),notes:text('notes')})
      }}>
        {source.slug && <p>{source.title} · <button type="button" className="underline"
          onClick={()=>setSource({...source,slug:null})}>Switch to custom destination</button></p>}
        <label>Destination<input className={field} name="destination" required maxLength={100} readOnly={!!source.slug} defaultValue={source.destination}/></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label>Start date (future day in India, IST)
            <input className={field} name="date" type="date" required defaultValue={current?.date}
              min={new Date(Date.now()+86400000+330*60000).toISOString().slice(0,10)}/></label>
          <label>Travelers (1–12)<input className={field} name="travelers" type="number" min={1} max={12} required defaultValue={current?.travelers ?? 1}/></label>
        </div>
        <fieldset className="grid gap-4 sm:grid-cols-3">
          <legend>Preferences</legend>
          {(Object.keys(options) as (keyof typeof options)[]).map(key=><label key={key} className="capitalize">{key}
            <select className={field} name={key} defaultValue={(current || blank)[key]}>
              {['Flexible',...options[key]].map(option=><option key={option}>{option}</option>)}
            </select>
          </label>)}
        </fieldset>
        <label>Optional notes (500 characters). Leave out sensitive information and identity documents.
          <textarea name="notes" className={field} maxLength={500} defaultValue={current?.notes}/>
        </label>
        <p>{source.slug ? 'My trips will show a demo estimate for your group, excluding taxes, travel to pickup, extras and preference changes.' : 'Custom plans have no price estimate.'}</p>
        <button className={button} disabled={busy}>Save draft</button>
      </form>}
    </main>
  </>
}
