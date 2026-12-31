'use client'
import { TestPayment } from './TestPayment'

import { useEffect, useRef, useState } from 'react'
import type { DemoBooking, Preview } from '../../../../contracts/bookings'
import { Header } from '@/components/Header'
import { money } from './tours'

const endpoint = '/api/auth/bookings'
const label = 'Simulated / no reservation / no charge'
const button = 'mt-4 cursor-pointer rounded-lg bg-brand px-5 py-3 font-semibold text-white disabled:opacity-60'
const link = 'text-brand underline'

function login() {
  location.replace('/login?returnTo='+encodeURIComponent(location.pathname+location.search))
}

function Summary({item}:{item:Preview}) {
  return <>
    <h2 className="text-xl font-semibold">{item.title}</h2>{item.tier&&<p className="ri-eyebrow mt-2">{item.tier} tier</p>}{item.tier_snapshot&&<dl className="my-3 grid gap-2 text-sm">{([["Stay",item.tier_snapshot.stay],["Meals",item.tier_snapshot.meals],["Transport",item.tier_snapshot.transport],["Activities",item.tier_snapshot.activities],["Day pacing",item.tier_snapshot.pace]]).map(([k,v])=>v&&<div key={k}><dt className="font-semibold">{k}</dt><dd>{v}</dd></div>)}</dl>}
    <p className="mt-2">{item.date} IST · Pickup in {item.pickup}</p>
    <p className="my-3 font-semibold">{money(item.price)} × {item.travelers} travelers = {money(item.total)} INR</p>
    <p className="text-sm text-muted">Demo package price only. Excludes taxes, travel to pickup, extras and preference changes. No quote or availability check.</p>
    <p className="mt-2 text-sm font-semibold">{label}</p>
  </>
}

export function BookingSandbox({checkout=false}:{checkout?:boolean}) {
  const [preview,setPreview] = useState<Preview>()
  const [records,setRecords] = useState<DemoBooking[]>()
  const [detail,setDetail] = useState(false)
  const [error,setError] = useState('')
  const [retry,setRetry] = useState(0)
  const [busy,setBusy] = useState(false)
  const [notice,setNotice] = useState('')
  const sending = useRef(false)

  useEffect(()=>{
    const controller = new AbortController()
    const {signal} = controller
    async function load() {
      setError('')
      setNotice('')
      setPreview(undefined)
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
          setError(res.status===404 ? 'Record unavailable. Checkout requires a future draft with a public package.' : 'Sandbox unavailable.')
          return
        }
        const data = await res.json()
        if (signal.aborted) return
        if (checkout) setPreview(data[0])
        else setRecords(data)
      } catch { if (!signal.aborted) setError('Could not load the sandbox.') }
    }
    void load()
    return ()=>controller.abort()
  },[checkout,retry])

  async function submit(cancel?:DemoBooking) {
    if (sending.current || (!cancel && !preview)) return
    if (cancel && !window.confirm('Cancel this simulated booking? This only updates your local history.')) return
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
    <main id="main-content" tabIndex={-1} className="ri-workflow mx-auto max-w-3xl px-5 py-10">
      <nav className="flex flex-wrap gap-5 text-brand underline">
        <a href="/account">Account</a><a href="/trips">My trips</a><a href="/bookings">Demo bookings</a><a href="/reviews">Private demo reviews</a>
      </nav>
      <h1 className="mt-8 text-3xl font-semibold">{checkout ? 'Demo checkout' : detail ? 'Demo booking details' : 'Demo booking history'}</h1>
      <p className="my-4 font-semibold">{label}</p>
      <p role="status">{busy ? 'Updating local history…' : notice || (!preview && !records && !error ? 'Loading…' : '')}</p>
      {error && <p role="alert" className="my-4">{error} <button className={link} onClick={()=>setRetry(retry+1)}>Reload</button></p>}
      {preview && <section className="mt-6 border-t border-ink/20 py-6">
        <Summary item={preview}/>
        <p className="mt-5">This creates a local history record. Later changes to the draft will not change the record.</p>
        <button className={button} disabled={busy} onClick={()=>submit()}>Create demo booking</button>
      </section>}
      {records?.length===0 && <p>No demo bookings yet. <a href="/trips" className={link}>Review a trip draft</a></p>}
      {records?.map(item=><article key={item.id} className="mt-5 border-t border-ink/20 py-6">
        <p className="mb-2 font-semibold text-brand">{item.status==='simulated_cancelled'?'Simulated · Cancelled':'Simulated · Created'}</p>
        <Summary item={item}/>
        {detail ? <>
          <p className="mt-4 text-sm wrap-anywhere">Local reference: {item.id}</p>
          <p>Created {new Date(item.created_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})} IST</p>
          <a className="block py-3 text-brand underline" href={'/support?booking='+item.id}>Create local support request</a>
          <a className="block py-3 underline" href={'/payments?booking='+item.id}>View test payment history</a>
          <TestPayment booking={item.id} cancelled={!!item.cancelled_at}/>
          {item.cancelled_at ? <p>Cancelled {new Date(item.cancelled_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})} IST</p>
            : <button className={button} disabled={busy} onClick={()=>submit(item)}>Cancel demo booking</button>}
        </> : <a className="mt-4 inline-block text-brand underline" href={'/bookings?id='+item.id}>View demo record</a>}
      </article>)}
    </main>
  </>
}
