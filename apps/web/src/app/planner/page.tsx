'use client'

import { useEffect, useRef, useState } from 'react'
import { Header } from '@/components/Header'
import { TravelPhoto } from '@/components/TravelPhoto'
import styles from '../journey-tools.module.css'
import { money } from '@/features/tours'
import type { Destination } from '../../../../../contracts/catalog'
import type { Plan } from '../../../../../contracts/planner'

const field=styles.field
const indiaDate=(offset:number)=>new Date(Date.now()+330*60000+offset*86400000).toISOString().slice(0,10)

const themes=[
  {name:'All experiences',value:'',hint:'Explore the full catalogue'},
  {name:'Coast & water',value:'coast',hint:'Backwaters, beaches and coastal towns',places:['alappuzha','gokarna','vizag','rameswaram','munnar']},
  {name:'Hills & nature',value:'nature',hint:'Tea gardens, valleys and hills',places:['araku','vizag','mysuru','munnar','madurai']},
  {name:'Culture & heritage',value:'heritage',hint:'Temples, palaces and city walks',places:['hyderabad','warangal','gokarna','mysuru','madurai','rameswaram']},
] as const
export default function Planner() {
  const [region,setRegion]=useState('')
  const [theme,setTheme]=useState('')
  const [destination,setDestination]=useState('')
  const [days,setDays]=useState(3)
  const [travelers,setTravelers]=useState(2)
  const [budget,setBudget]=useState('20000')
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
    new FormData(form).forEach((value,key)=>{if(['destination','date','days','travelers','budget'].includes(key))query.set(key,String(value))})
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

  const themed=themes.find(x=>x.value===theme)
  const filtered=places.filter(p=>(!region||p.region===region)&&(!themed||!('places' in themed)||(themed.places as readonly string[]).includes(p.slug)))
  const needsDestination=Boolean(region||theme)
  const chooseRegion=(value:string)=>{setRegion(value);setDestination('')}
  const chooseTheme=(value:string)=>{setTheme(value);setDestination('')}
  return <><Header/><main id="main-content" tabIndex={-1} className={styles.shell}>
    <div className={styles.breadcrumb}><a href="/">Home</a><span aria-hidden="true">/</span><span>Trip finder</span></div>
    <section className={styles.hero}>
      <div className={styles.heroPhoto}><TravelPhoto region="Kerala" destination="munnar" hero/></div>
      <div className={styles.heroCopy}><p className={styles.kicker}>ROAM INDIA / TRIP FINDER</p><h1>Find the journey<br/> that fits you.</h1><p>Let your interests, time and budget lead you to a real itinerary from our South India collection.</p><span className={styles.heroCaption}>Munnar, Kerala · destination reference</span></div>
    </section>
    <form className={styles.finderForm} onChange={()=>{setPlan(undefined);setError('')}} onSubmit={e=>{e.preventDefault();void search(e.currentTarget)}}>
      <div className={styles.finderMain}>
        <section className={styles.step}><div className={styles.stepHeading}><span>01</span><div><h2>What kind of escape?</h2><p>Choose an inspiration to narrow destination ideas.</p></div></div>
          <fieldset disabled={busy} className={styles.themeGrid}><legend className="sr-only">Travel inspiration</legend>
          {themes.map(t=><label className={styles.themeOption} key={t.value}><input name="inspiration" type="radio" checked={theme===t.value} onChange={()=>chooseTheme(t.value)}/><span><strong>{t.name}</strong><small>{t.hint}</small></span></label>)}
          </fieldset>
          <div className={styles.fieldGrid}>
            <label>Region<select className={field} value={region} onChange={e=>chooseRegion(e.target.value)} disabled={busy}><option value="">All South India</option>{['Andhra Pradesh','Telangana','Karnataka','Kerala','Tamil Nadu'].map(r=><option key={r}>{r}</option>)}</select></label>
            <label>Destination<select name="destination" className={field} value={destination} required={needsDestination} onChange={e=>setDestination(e.target.value)} disabled={busy || failed}><option value="">{needsDestination?'Choose a matching destination':'Any destination'}</option>{filtered.map(place=><option key={place.slug} value={place.slug}>{place.place}</option>)}</select></label>
          </div>
          {needsDestination&&!filtered.length&&!failed&&<p className={styles.muted}>No destination matches both selections. <button type="button" className={styles.textButton} onClick={()=>{chooseTheme('');chooseRegion('')}}>Clear inspiration and region</button></p>}
          {failed&&<p role="alert">Destination options unavailable. <button type="button" className={styles.textButton} onClick={()=>retry(n=>n+1)}>Retry options</button></p>}
        </section>
        <section className={styles.step}><div className={styles.stepHeading}><span>02</span><div><h2>Set the pace</h2><p>Find tours with exactly this many days.</p></div></div>
          <div className={styles.fieldGrid}>
            <label>Trip length (days)<input className={field} name="days" type="number" min={1} max={30} value={days} onChange={e=>setDays(e.target.valueAsNumber||0)} required disabled={busy}/></label>
            <label>Travellers<input name="travelers" className={field} type="number" min={1} max={12} value={travelers} onChange={e=>setTravelers(e.target.valueAsNumber||0)} required disabled={busy}/></label>
            <label className={styles.fullWidth}>Departure date in India <small>(optional)</small><input type="date" name="date" className={field} onFocus={e=>{e.currentTarget.min=indiaDate(1);e.currentTarget.max=indiaDate(365)}} disabled={busy}/></label>
          </div>
          <p className={styles.muted}>If you select a date, only fictional departures with enough demo seats match. No date means seats are not checked.</p>
        </section>
        <section className={styles.step}><div className={styles.stepHeading}><span>03</span><div><h2>Make the budget yours</h2><p>Set the total package budget for everyone travelling.</p></div></div>
          <label>Total group budget (INR)<input className={field} name="budget" type="number" min={1} max={999999999} required value={budget} onChange={e=>setBudget(e.target.value)} disabled={busy}/></label>
          <div className={styles.quickAmounts}>{[10000,20000,35000,50000].map(v=><button key={v} type="button" onClick={()=>{setBudget(String(v));setPlan(undefined);setError('')}} aria-pressed={budget===String(v)} disabled={busy}>{money(v)}</button>)}</div>
        </section>
      </div>
      <aside className={styles.aside}><p className={styles.kicker}>YOUR TRIP BRIEF</p><h2>Ready to roam?</h2><dl><div><dt>Destination</dt><dd>{places.find(p=>p.slug===destination)?.place||'Any destination'}</dd></div><div><dt>Length</dt><dd>{days||'—'} {days===1?'day':'days'}</dd></div><div><dt>Group</dt><dd>{travelers||'—'} {travelers===1?'traveller':'travellers'}</dd></div><div><dt>Total budget</dt><dd>{Number(budget)>0?money(Number(budget)):'—'}</dd></div></dl><div className={styles.summaryPrice}><small>Budget per traveller</small><strong>{Number(budget)>0&&travelers>0?money(Math.floor(Number(budget)/travelers)):'—'}</strong></div><button className="ri-btn ri-btn-primary w-full" type="submit" disabled={busy||needsDestination&&!destination}>{busy?'Finding tours…':'Find my journeys →'}</button><p>Matches come from our demo catalogue, up to three, lowest total price first. Estimates cover the package only.</p><a href="/customize" className={styles.textButton}>Prefer your own route? Customize a trip</a></aside>
    </form>
    {busy&&<p className={styles.status} role="status">Searching the demo catalogue for eligible packages…</p>}
    {error&&<p className={styles.status} role="alert">{error}</p>}
    {plan&&<section className={styles.resultSection}>
      <div className={styles.resultHeading}><div><p className={styles.kicker}>YOUR MATCHES</p><h2 ref={heading} tabIndex={-1}>{plan.matches.length?plan.matches.length+' journeys for your brief':'No matches this time'}</h2></div><span>{plan.preferences.days} days · {plan.preferences.travelers} travellers · up to {money(plan.preferences.budget)}</span></div>
      {!plan.matches.length&&<div className={styles.emptyState}><h3>A different route might fit better.</h3><p>Try adjusting your exact trip length or group budget, clear the selected destination, or leave the optional date blank.</p><div className={styles.actionRow}><a className="ri-btn ri-btn-primary" href="/packages">Browse all tours</a><a className="ri-btn ri-btn-outline" href="/customize">Create my own route</a></div></div>}
      <div className={styles.resultGrid}>{plan.matches.map(tour=>{
        const place=places.find(p=>p.slug===tour.destination)
        const matchRegion=(['Andhra Pradesh','Telangana','Karnataka','Kerala','Tamil Nadu'] as const).find(r=>r===place?.region)
        return <article key={tour.slug} className={styles.tripCard}>
          {matchRegion&&<div className={styles.cardPhoto}><TravelPhoto region={matchRegion} destination={tour.destination} imageKey={tour.slug==='canal-stay'?'kerala-hero':undefined}/><span>{tour.days} days</span></div>}
          <div className={styles.cardBody}><p className={styles.kicker}>{place?.region||tour.place}</p><h3><a href={'/packages/'+tour.slug}>{tour.title}</a></h3><p className={styles.muted}>Start: {tour.pickup}</p><div className={styles.resultPrice}><small>Estimated package total · {plan.preferences.travelers} travellers</small><strong>{money(tour.total)}</strong><span>{money(tour.price)} per person · {money(plan.preferences.budget-tour.total)} under budget</span></div><p className={styles.muted}>{plan.preferences.date?'Demo seats matched on '+plan.preferences.date+' (not reserved).':'Dates and seats not checked.'}</p><details><summary>What's excluded</summary><p>{tour.exclusions}</p></details><a className="ri-btn ri-btn-primary w-full" href={'/packages/'+tour.slug}>View tour & tiers →</a></div>
        </article>
      })}</div>
      <p className={styles.muted}>Indicative package prices only. Taxes, travel to the pickup location and listed extras are excluded. There are no real reservations or payments.</p>
    </section>}
    <section className={styles.bottomBanner}><div><p className={styles.kicker}>WANT A DIFFERENT ROUTE?</p><h2>Make it your own journey.</h2><p>Choose your stops and the services you want, even if you're only planning an itinerary.</p></div><a className="ri-btn ri-btn-light" href="/customize">Customize a trip →</a></section>
  </main></>
}