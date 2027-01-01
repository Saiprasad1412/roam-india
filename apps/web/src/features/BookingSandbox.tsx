'use client'
import {AccountSectionNav} from '@/components/AccountSectionNav'
import {useLocale} from '@/lib/locale'
import {recordsText} from '@/features/recordsLocale'
import { TestPayment } from './TestPayment'

import { useEffect, useRef, useState } from 'react'
import type { DemoBooking, Preview } from '../../../../contracts/bookings'
import { Header } from '@/components/Header'
import { money } from './tours'
import {PriceEstimate} from './PriceEstimate'
import {departureDate} from './departureSchedule'
import './departures-editorial.css'

const endpoint = '/api/auth/bookings'
const label = 'Simulated / no reservation / no charge'
const button = 'mt-4 cursor-pointer rounded-lg bg-brand px-5 py-3 font-semibold text-white disabled:opacity-60'
const link = 'text-brand underline'

function login() {
  location.replace('/login?returnTo='+encodeURIComponent(location.pathname+location.search))
}

function Summary({item}:{item:Preview}) {
 const {locale}=useLocale();const tx=(value:string)=>recordsText(value,locale)
  return <>
    <h2 className="text-xl font-semibold"><span lang="en">{item.title}</span></h2>{item.tier&&<p className="ri-eyebrow mt-2">{item.tier} {tx("tier")}</p>}{item.tier_snapshot&&<dl className="my-3 grid gap-2 text-sm">{([["Stay",item.tier_snapshot.stay],["Meals",item.tier_snapshot.meals],["Transport",item.tier_snapshot.transport],["Activities",item.tier_snapshot.activities],["Day pacing",item.tier_snapshot.pace]]).map(([k,v])=>v&&<div key={k}><dt className="font-semibold">{tx(k??"")}</dt><dd lang="en">{v}</dd></div>)}</dl>}
    <p className="mt-2">{departureDate(item.date).full} IST · {tx("Pickup in")} <span lang="en">{item.pickup}</span></p>
    <PriceEstimate price={item.price} travellers={item.travelers} tier={item.tier??undefined}/><p className="mt-2 text-sm font-semibold">{tx("Server-reviewed package subtotal:")} {money((item as DemoBooking).package_subtotal??item.total)} INR</p>{(item as DemoBooking).transport_supplement!=null&&<p className="text-sm font-semibold">Additional transport: {money((item as DemoBooking).transport_supplement!)} · Total demo payment: {money(item.total)}</p>}
    <p className="text-sm text-muted">{tx("Demo package price only. Excludes taxes, travel to pickup, extras and preference changes. No quote or availability check.")}</p>
    <p className="mt-2 text-sm font-semibold">{tx(label)}</p>{locale==="te"&&<p className="text-sm text-muted">{tx("Package and provider details remain in their original language.")}</p>}
  </>
}

export function BookingSandbox({checkout=false}:{checkout?:boolean}) {
 const {locale}=useLocale();const tx=(value:string)=>recordsText(value,locale)
  const [preview,setPreview] = useState<Preview>()
  const [records,setRecords] = useState<DemoBooking[]>()
  const [detail,setDetail] = useState(false)
  const [error,setError] = useState('')
  const [retry,setRetry] = useState(0)
  const [busy,setBusy] = useState(false)
  const [notice,setNotice] = useState('')
  const [understood,setUnderstood]=useState(false)
  const sending = useRef(false)

  useEffect(()=>{
    const controller = new AbortController()
    const {signal} = controller
    async function load() {
      setError('')
      setNotice('')
      setPreview(undefined)
      setUnderstood(false)
      setRecords(undefined)
      const param = checkout ? 'draft' : 'id'
      const value = new URLSearchParams(location.search).get(param)
      setDetail(!checkout && value!==null)
      if ((checkout || value!==null) && !/^[a-f0-9-]{36}$/.test(value || '')) {
        setError('Choose a future package draft from My trips or open a record from Demo bookings.')
        return
      }
      try {
        const res = await fetch(endpoint+(value?'?'+param+'='+value:''),{signal,cache:'no-store'})
        if (res.status===401) return login()
        if (!res.ok) {
          setError(res.status===404 ? 'Record unavailable. Checkout requires a future draft with a public package.' : 'Booking information unavailable.')
          return
        }
        const data = await res.json()
        if (signal.aborted) return
        if (checkout) setPreview(data[0])
        else setRecords(data)
      } catch { if (!signal.aborted) setError('Could not load booking information.') }
    }
    void load()
    return ()=>controller.abort()
  },[checkout,retry])

  async function submit(cancel?:DemoBooking) {
    if (sending.current || (!cancel && (!preview||!understood))) return
    if (cancel && !window.confirm(tx('Cancel this simulated booking? This only updates your demo booking history.'))) return
    sending.current = true
    setBusy(true)
    setNotice('')
    setError('')
    try {
      const storage = 'demo-checkout:'+preview?.revision
      let body
      if (cancel) body = {action:'cancel',id:cancel.id}
      else if (preview) {
        const key = sessionStorage.getItem(storage) || crypto.randomUUID()
        sessionStorage.setItem(storage,key)
        body = {action:'create',key,draft:preview.draft,revision:preview.revision}
      }
      const response = await fetch(endpoint,{
        method:'POST',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},
        body:JSON.stringify(body),
      })
      if (response.status===401) return login()
      if (response.status===409) {
        if (cancel) {setError('Allocated test seats require separate review. Cancellation blocked.');return}
        setPreview(undefined)
      setUnderstood(false)
        setError('This review is stale or conflicts with an earlier request. Reload and review the draft again.')
        return
      }
      if (!response.ok) throw new Error()
      const [record]:DemoBooking[] = await response.json()
      if (cancel) {
        setRecords(items=>items?.map(item=>item.id===record.id ? record : item))
        setNotice('Demo booking cancelled.')
      } else {
        location.replace('/bookings?id='+record.id)
        sessionStorage.removeItem(storage)
      }
    } catch { setError('Could not confirm the change. Check Demo bookings or retry in this tab.') }
    finally { sending.current = false; setBusy(false) }
  }

  return <>
    <Header/>
    <main lang={locale} id="main-content" tabIndex={-1} className="ri-workflow ri-account-records mx-auto max-w-5xl px-5 py-10">
      {!checkout&&<AccountSectionNav/>}<nav className="flex flex-wrap gap-5 text-brand underline">
        <a href="/account">{tx('Account')}</a>{checkout?<a href="/trips">{tx('My trips')}</a>:detail?<a href="/bookings">{tx('Demo bookings')}</a>:null}
      </nav>
      <section className="ri-page-lead"><h1>{tx(checkout ? 'Demo checkout' : detail ? 'Demo booking details' : 'Demo booking history')}</h1></section>
      <p className="my-4 font-semibold">{tx(label)}</p>{checkout&&<ol aria-label={tx("Demo booking steps")} className="grid grid-cols-3 gap-2 text-sm mb-5"><li className="border rounded-lg p-3">1 · {tx("Plan drafted")}</li><li aria-current="step" className="bg-brand text-white rounded-lg p-3 font-semibold">2 · {tx("Review estimate")}</li><li className="border rounded-lg p-3 text-muted">3 · {tx("Demo record")}</li></ol>}
      <p role="status">{tx(busy ? 'Updating local history…' : notice || (!preview && !records && !error ? 'Loading…' : ''))}</p>
      {error && <p role="alert" className="my-4">{tx(error)} <button className={link} onClick={()=>setRetry(retry+1)}>{tx("Reload")}</button></p>}
      {preview && <section className="mt-6 border-t border-ink/20 py-6">
        <Summary item={preview}/>
        <p className="mt-5">{tx("This creates a simulated booking record, not a real reservation. The server revalidates the selected package price and reviewed revision. Later draft changes do not alter the record.")}</p>
        <label className="flex gap-3 items-start mt-5 text-sm"><input type="checkbox" className="mt-1 accent-brand" checked={understood} onChange={e=>setUnderstood(e.target.checked)}/><span>{tx("I understand this is a simulated booking, no payment or real reservation is made, and cancellation follows the")} <a className="text-brand underline" href="/terms#cancellation">{tx("preview terms")}</a>.</span></label><button className={button} disabled={busy||!understood} onClick={()=>submit()}>{tx("Create demo booking")}</button><a className="ml-4 text-brand underline text-sm" href="/trips">{tx("Edit my trip")}</a>
      </section>}
      {records?.length===0 && <p>{tx("No demo bookings yet.")} <a href="/trips" className={link}>{tx("Review a trip draft")}</a></p>}
      {records?.map(item=><article key={item.id} className="ri-panel mt-5">
        <p className="mb-2 font-semibold text-brand">{tx(item.status==='simulated_cancelled'?'Simulated · Cancelled':'Simulated · Created')}</p>
        {detail?<Summary item={item}/>:<><h2 className="text-xl font-semibold" lang="en">{item.title}</h2><p className="my-2">{departureDate(item.date).full} IST · {tx('Pickup in')} <span lang="en">{item.pickup}</span>{item.tier?' · '+item.tier:''}</p><p className="font-semibold">{money((item as DemoBooking).package_subtotal??item.total)} INR</p>{(item as DemoBooking).transport_supplement!=null&&<p className="text-sm font-semibold">Additional transport: {money((item as DemoBooking).transport_supplement!)} · Total demo payment: {money(item.total)}</p>}</>}
        {detail ? <>
          <p className="mt-4 text-sm wrap-anywhere">{tx("Demo booking reference:")} <span lang="en">{item.id}</span></p>
          <p>{tx("Created")} {new Date(item.created_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})} IST</p>
          <a className="block py-3 text-brand underline" href={'/support?booking='+item.id}>{tx("Contact Support")}</a>
          {item.simulation_payment_id?<section className="mt-4 rounded-xl border p-4"><p className="font-semibold text-brand">Verified full demo payment · {money(item.total)}</p><p className="text-sm text-muted">Simulated only. No funds moved. No supplier reservation confirmed. Cancellation changes this demo record only.</p><a className="text-brand underline text-sm" href={'/payments?booking='+item.id+'&kind=simulator'}>View simulated payment history</a>{item.traveller_details?.length?<><h3 className="font-semibold mt-3">Your private traveller details</h3><ul>{item.traveller_details.map((person,index)=><li key={index}>{person.name} · Age {person.age}</li>)}</ul></>:null}{item.booking_contact&&item.checkout_transport?<div className="mt-4 grid gap-2 text-sm"><h3 className="font-semibold">Private contact and pickup information</h3><p>Account email: {item.booking_contact.email} ({item.booking_contact.emailStatus==='provider-linked'?'provider-linked':'account-linked'})</p><p>Mobile: {item.booking_contact.mobile} (format-validated, no OTP)</p><p>Vehicle plan: {item.checkout_transport.vehicle.count} × {item.checkout_transport.vehicle.label}</p><p>Pickup: {item.checkout_transport.pickup.label}{item.booking_contact.pickupPoint?' · '+item.booking_contact.pickupPoint:''}</p><p>Drop: {item.checkout_transport.drop.label}{item.booking_contact.dropPoint?' · '+item.booking_contact.dropPoint:''}</p>{item.booking_contact.diet&&<p>Dietary preference: {item.booking_contact.diet}</p>}{item.booking_contact.access&&<p>Accessibility preference: {item.booking_contact.access}</p>}{item.booking_contact.emergencyName&&<p>Emergency contact: {item.booking_contact.emergencyName} · {item.booking_contact.emergencyMobile}</p>}</div>:null}</section>:<><a className="block py-3 underline" href={'/payments?booking='+item.id+'&kind=gateway'}>{tx("View test payment history")}</a><TestPayment booking={item.id} cancelled={!!item.cancelled_at}/></>}
          {item.cancelled_at ? <p>{tx("Cancelled")} {new Date(item.cancelled_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})} IST</p>
            : <button className={button} disabled={busy} onClick={()=>submit(item)}>{tx("Cancel demo booking")}</button>}
        </> : <a className="mt-4 inline-block text-brand underline" href={'/bookings?id='+item.id}>{tx("View demo record")}</a>}
      </article>)}
    </main>
  </>
}
