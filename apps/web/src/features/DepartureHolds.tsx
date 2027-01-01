'use client'
import {usePackageDepartureText} from './packageDepartureLocale'
import {deadlineRead} from '@/lib/deadlineRead'

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import {PriceEstimate} from './PriceEstimate'
import {packageReturnPath} from './packagePricing'
import type { Departure, Hold } from '../../../../contracts/holds'
import type { TourTier } from '../../../../contracts/catalog'
import {departureDate,maxHoldSeats,canHoldSeats,availabilityLabel,seatSelectionPercent,holdTimeRemaining} from './departureSchedule'
import './departures-editorial.css'
import {readCollection,type CollectionState} from '@/lib/collectionLoad'

const expiry = (v:string)=>new Date(v).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})

function HoldCountdown({expires}:{expires:string}){
 const {tr}=usePackageDepartureText()
 const [now,setNow]=useState<number|null>(null)
 useEffect(()=>{setNow(Date.now());const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer)},[expires])
 const remaining=now===null?null:holdTimeRemaining(expires,now)
 return <p className="font-semibold text-brand text-sm mt-2">{now===null?tr('Checking hold window.'):remaining?tr('Time left:')+' '+remaining:tr('Hold window ended; refresh to confirm')}</p>
}
export function DepartureHolds({slug,tier,price,travellers,setTravellers,initialDeparture}:{slug?:string;tier?:TourTier;price?:number;travellers?:number;setTravellers?:Dispatch<SetStateAction<number>>;initialDeparture?:string}) {
 const {locale,tr}=usePackageDepartureText()
  const [collection,setCollection] = useState<CollectionState<Departure|Hold>>({status:'loading'})
  const rows = collection.status==='ready'?collection.rows:[]
  const [busy,setBusy] = useState(true)
  const [error,setError] = useState('')
  const [notice,setNotice] = useState('')
  const [version,reload] = useState(0)
  const [chosenId,setChosenId]=useState<string|null>(initialDeparture??null)
  const [localQuantity,setLocalQuantity]=useState(1)
  const quantity=travellers??localQuantity
  const setQuantity=setTravellers??setLocalQuantity
  const [checkedAt,setCheckedAt]=useState<string|null>(null)
  const [holdExpiry,setHoldExpiry]=useState<string|null>(null)
  const pending = useRef(new Map<string,string>())
  const endpoint = '/api/auth/holds'
  function guest(replace=false) {
    setCollection({status:'redirecting'})
    setNotice('')
    const target='/login?returnTo='+encodeURIComponent(slug?packageReturnPath(slug,tier??'Essential',quantity,chosenId??undefined):'/holds')
    if (replace) location.replace(target)
    else location.assign(target)
  }
  useEffect(()=>{
    const controller = new AbortController()
    const {signal} = controller
    setBusy(true)
    setCollection({status:'loading'})
    setError('')
    deadlineRead(slug?'/api/departures/'+slug:endpoint,{signal,cache:'no-store'},async res=>{
        const next = await readCollection<Departure|Hold>(res)
        if (signal.aborted) return
        if (next.status==='redirecting') {guest(!slug);return}
        setCollection(next)
        if(next.status==='ready'){setCheckedAt(new Date().toISOString());if(slug)setChosenId(previous=>previous??next.rows.find(row=>'remaining' in row&&row.remaining>0)?.id??null)}
        if (next.status==='unavailable') setError('Could not load demo inventory. Please refresh.')
      }).catch(()=>{if (!signal.aborted) {
        setCollection({status:'unavailable'})
        setError('Could not load demo inventory. Please refresh.')
      }})
      .finally(()=>{if (!signal.aborted) setBusy(false)})
    return ()=>controller.abort()
  },[slug,version])

  useEffect(()=>{
    const refreshOnRestore=(event:PageTransitionEvent)=>{
      if (!event.persisted) return
      setCollection({status:'loading'})
      setNotice('')
      reload(v=>v+1)
    }
    window.addEventListener('pageshow',refreshOnRestore)
    return ()=>window.removeEventListener('pageshow',refreshOnRestore)
  },[])

  const waiting=busy || collection.status==='loading' || collection.status==='redirecting'

  async function change(id:string,seats?:number) {
    if (waiting) return
    const tag = id+':'+seats
    const key = pending.current.get(tag) ?? crypto.randomUUID()
    pending.current.set(tag,key)
    setBusy(true)
    setNotice('')
    try {
      const res = await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},
        body:JSON.stringify(seats?{action:'create',id,seats,key}:{action:'release',id})})
      if (res.status===401) {guest(!slug);return}
      if (res.status===403) {
        setCollection({status:'unavailable'})
        setError('Access unavailable. Refresh to check the current account.')
        setBusy(false)
        return
      }
      if (!res.ok) throw Error()
      const [hold]:Hold[] = await res.json()
      pending.current.delete(tag)
      if(hold.status==='active')setHoldExpiry(hold.expires);else setHoldExpiry(null)
      setNotice(hold.status==='active'?'Demo hold expires '+expiry(hold.expires)+' IST.':'Demo hold status: '+hold.status)
      reload(v=>v+1)
    } catch {
      setError('Could not confirm this change. Check My demo holds and refresh before retrying.')
      setBusy(false)
    }
  }

  const departures=rows.filter((r):r is Departure=>'remaining' in r)
  const chosen=chosenId===null?departures.find(d=>d.remaining>0):departures.find(d=>d.id===chosenId)
  const max=chosen?maxHoldSeats(chosen.remaining):0
  const valid=!!chosen&&canHoldSeats(chosen.remaining,quantity)
  const statusText=collection.status==='redirecting'?'Redirecting to sign in.':waiting?'Checking departure inventory.':notice
  const refresh=()=>{setNotice('');reload(v=>v+1)}
  if(slug)return <section lang={locale} className="ri-departures" aria-labelledby="departures-title">
    <div className="ri-departures-heading"><div><p className="ri-eyebrow">{tr("Plan your travel dates")}</p><h2 id="departures-title">{tr("Upcoming departures")}</h2><p>{tr("Choose a scheduled demo date and see the seats currently available for this itinerary.")}</p></div><div className="ri-departures-actions"><span className="ri-departures-demo">{tr("DEMO · SIMULATED INVENTORY")}</span><button type="button" disabled={waiting} className="ri-btn ri-btn-outline" onClick={refresh}><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2 6M20 4v7h-7"/></svg>{tr("Check availability")}</button></div></div>
    <div className="ri-departures-meta"><span><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/></svg>{collection.status==='ready'?departures.length+' '+tr(departures.length===1?'upcoming date':'upcoming dates'):tr('Checking dates')}</span><span>{tr("India time (IST)")}</span>{checkedAt&&<span>{tr("Last checked")} {new Date(checkedAt).toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'})} IST</span>}<a href="/holds">{tr("My demo holds")} ↗</a></div>
    <p role="status" className={notice?'ri-departures-feedback':'ri-departures-status'}>{tr(statusText)}</p>{holdExpiry&&<div className="ri-departures-feedback"><HoldCountdown expires={holdExpiry}/><p className="text-xs">{tr("The server determines actual expiry.")} <a href="/holds" className="underline">{tr("Manage demo holds")}</a></p></div>}
    {error&&<div role="alert" className="ri-departures-error"><strong>{tr("Departure inventory not available.")}</strong><p>{tr(error)}</p><button type="button" disabled={waiting} onClick={refresh} className="ri-btn ri-btn-outline">{tr("Try again")}</button></div>}
    {!error&&collection.status==='ready'&&!departures.length&&<div className="ri-departures-empty"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m5 4 8 4m0-4-8 4"/></svg><h3>{tr("No upcoming demo dates yet")}</h3><p>{tr("Start a private planning draft without a departure, or browse other journeys.")}</p><a href={'/customize?package='+slug+(tier?'&tier='+tier:'')+'&travelers='+quantity} className="ri-btn ri-btn-primary">{tr("Plan your trip")}</a><a href="/packages" className="ri-btn ri-btn-outline">{tr("Browse packages")}</a></div>}
    {!error&&departures.length>0&&<div className="ri-departures-grid">
      <fieldset className="ri-departures-dates" disabled={waiting}><legend>{tr("Choose a date")}</legend><div className="ri-date-cards">{departures.map(row=>{
        const info=departureDate(row.date),full=maxHoldSeats(row.remaining)===0,selected=chosen?.id===row.id
        return <label key={row.id} className={'ri-date-card '+(selected?'selected ':'')+(full?'unavailable':'')}><input type="radio" name="departure-date" value={row.id} checked={selected} disabled={full||waiting} onChange={()=>{setChosenId(row.id);setNotice('')}}/><div lang="en" className="ri-date-calendar"><span>{info.month}</span><strong>{info.day}</strong><small>{info.weekday}</small></div><div className="ri-date-availability"><span className={'ri-seat-status '+(full?'full':row.remaining<=3?'limited':'open')}><i aria-hidden="true"/>{tr(availabilityLabel(row.remaining))}</span><strong>{full?tr('No seats available'):row.remaining+' '+tr(row.remaining===1?'seat':'seats')+' '+tr('left')}</strong><small>{tr("Demo seats available")}</small></div></label>
      })}</div></fieldset>
      <aside className="ri-departures-summary"><p className="ri-eyebrow">{tr("Your selection")}</p><h3>{chosen?<span lang="en">{departureDate(chosen.date).full}</span>:tr('Choose an available date')}</h3><p>{tr(chosen?'Departure date · IST':'Select a date with available demo seats.')}</p>
        {tier&&<div className="ri-departure-tier"><strong>{tr("Selected style:")} <span lang="en">{tier}</span></strong><p>{tr(tier==='Essential'?'Fixed common meetup & shared transport.':'Private door transfer quote remains separate; a time-limited date hold does not confirm a private vehicle.')}</p></div>}
        {chosen&&chosen.remaining>0?<form className="ri-seat-form" onSubmit={e=>{e.preventDefault();if(valid)void change(chosen.id,quantity)}}>
          <label htmlFor="departure-seat-count">{tr("Travellers")}</label><div className="ri-seat-stepper"><button type="button" aria-label={tr("Decrease seats")} disabled={waiting||quantity<=1} onClick={()=>setQuantity(n=>Math.max(1,Math.min(max,n-1)))}>−</button><input id="departure-seat-count" name="seats" type="number" min={1} max={max} required value={quantity||''} disabled={waiting} onChange={e=>setQuantity(Number(e.target.value))}/><button type="button" aria-label={tr("Increase seats")} disabled={waiting||quantity>=max} onClick={()=>setQuantity(n=>Math.min(max,n+1))}>+</button></div>
          <div className="ri-seat-meter-label"><span>{valid?quantity:'—'} selected</span><span>{chosen.remaining} {tr("available now")}</span></div><div role="meter" aria-label={tr("Your selection of currently available demo seats")} aria-valuemin={0} aria-valuemax={chosen.remaining} aria-valuenow={valid?quantity:0} className="ri-seat-selection-meter"><span style={{width:seatSelectionPercent(chosen.remaining,quantity)+'%'}}/></div>
          {!valid&&<p className="ri-seat-invalid">Choose 1–{max} seats for this date.</p>}
          <div>{typeof price==='number'&&<PriceEstimate price={price} travellers={quantity} tier={tier} compact/>}</div><button className="ri-btn ri-btn-primary w-full" disabled={waiting||!valid}>{tr('Hold')} {valid?quantity:''} {tr('demo')} {tr(valid&&quantity===1?'seat':'seats')}<span lang="en" className="sr-only"> for {chosen.date}</span> <span aria-hidden="true">↗</span></button><p className="ri-seat-note">{tr("Temporary demo hold for up to 10 minutes, or until the departure day begins. Final availability is checked at hold time.")}</p>
        </form>:<div className="ri-seat-unavailable">{tr("No bookable demo seats selected. Try another date or refresh inventory.")}</div>}
      </aside>
    </div>}
    <div className="ri-departure-notice"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/></svg><div><strong>{tr("This is a planning preview, not a booking.")}</strong><p>{tr("Seats are shared itinerary inventory across all three tiers, not hotel rooms, supplier allotments or a fixed-date group batch. No payment, confirmed departure or real reservation is made.")}</p></div></div>
  </section>
  return <section lang={locale} className="ri-hold-history mt-8 border-t border-ink/15 py-6">
    <p className="my-3">{tr("Fictional seats only. Holds last up to ten minutes or until departure day starts in India. No real reservation, payment or booking.")}</p>
    <a className="text-brand underline" href="/packages">{tr("Browse packages")}</a><button className="ri-btn ri-btn-outline ml-4" disabled={waiting} onClick={refresh}>{tr("Refresh")}</button>
    <p role="status">{tr(statusText)}</p>{holdExpiry&&<div className="ri-departures-feedback"><HoldCountdown expires={holdExpiry}/><p className="text-xs">{tr("The server determines actual expiry.")} <a href="/holds" className="underline">{tr("Manage demo holds")}</a></p></div>}
    {error&&<p role="alert">{tr(error)}</p>}
    {!waiting&&!error&&collection.status==='ready'&&!rows.length&&<p>{tr("No demo holds yet.")}</p>}
    {!error&&<ul className="divide-y divide-ink/15">{rows.filter((row):row is Hold=>!('remaining' in row)).map(row=><li className="py-4" key={row.id}><strong lang="en">{row.title??'Unavailable tour'} · {row.date} IST</strong><p>{row.seats} {tr(row.seats===1?"seat":"seats")} · {row.status==='test_allocated'?tr("TEST allocation · No real reservation"):tr(row.status)+" "+tr("at last refresh")+" · "+tr("Expiry")+" "+expiry(row.expires)+" IST"}</p>{row.archived&&<p className="text-sm">Archived package · {row.plan?.route_stops?.join(' → ')}. No new holds.</p>}{['active','unavailable'].includes(row.status)&&<HoldCountdown expires={row.expires}/>} {['active','unavailable'].includes(row.status)&&<button className="ri-btn ri-btn-outline mt-2" disabled={waiting} onClick={()=>change(row.id)}>{tr("Release demo hold")}<span lang="en" className="sr-only"> for {row.date}</span></button>}</li>)}</ul>}
  </section>
}