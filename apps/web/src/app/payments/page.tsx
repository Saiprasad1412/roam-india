'use client'
import {useLocale} from '@/lib/locale'
import {recordsText} from '@/features/recordsLocale'

import { useEffect, useState } from 'react'
import { Header } from '@/components/Header'
import { inr } from '@/features/savings'
import type { PaymentPage, PaymentRecord } from '../../../../../contracts/paymentHistory'

const labels:Record<PaymentRecord['state'],string> = {
  creating:'Creating test order', ordered:'Test order created', unknown:'Test order outcome unknown',
  simulated:'Verified simulated full package payment', captured:'Test capture recorded', review:'Test capture flagged for review'
}

export default function Payments() {
 const {locale}=useLocale();const tx=(value:string)=>recordsText(value,locale)
  const [page,setPage] = useState(1)
  const [kind,setKind]=useState<'simulator'|'gateway'>()
  useEffect(()=>setKind(new URLSearchParams(location.search).get('kind')==='gateway'?'gateway':'simulator'),[])
  const [retry,setRetry] = useState(0)
  const [filtered,setFiltered] = useState(false)
  const [data,setData] = useState<PaymentPage>()
  const [error,setError] = useState('')
  useEffect(()=>{
    if(!kind)return
    const booking = new URLSearchParams(location.search).get('booking')
    const query = new URLSearchParams({page:String(page),kind})
    setFiltered(booking!==null)
    if (booking!==null) query.set('booking',booking)
    const controller = new AbortController()
    setError('')
    setData(undefined)
    async function load() {
      try {
        const res = await fetch('/api/auth/payments?'+query,{cache:'no-store',signal:controller.signal})
        if (controller.signal.aborted) return
        if (res.status===401) {
          const path = '/payments?'+new URLSearchParams({...(booking&&/^[a-f0-9-]{36}$/.test(booking)?{booking}:{}),kind:kind!})
          location.replace('/login?returnTo='+encodeURIComponent(path))
          return
        }
        if (res.status===403) return setError('Sign in with a customer account to see test records.')
        if (res.status===400) return setError('Invalid booking filter.')
        if (!res.ok) throw Error()
        const result:PaymentPage = await res.json()
        if (!controller.signal.aborted) setData(result)
      } catch {
        if (!controller.signal.aborted) setError('Could not load test records.')
      }
    }
    void load()
    return ()=>controller.abort()
  },[page,retry,kind])

  return <>
    <Header/>
    <main lang={locale} id="main-content" tabIndex={-1} className="ri-workflow mx-auto max-w-3xl space-y-5 px-5 py-10">
      <nav className="flex flex-wrap gap-4 underline" aria-label={tx("Account links")}>
        <a href="/account">{tx("Account")}</a><a href="/bookings">{tx("Demo bookings")}</a>
        {filtered && <a href="/payments">{tx("All test records")}</a>}
      </nav>
      <section className="ri-page-lead"><h1>{tx('Test payment history')}</h1><p>{tx('Simulation only. Amounts are test order values. No real charges or refunds. Newest demo bookings first.')}</p></section>
      <div className="flex flex-wrap gap-3" role="group" aria-label="Payment history type"><button className={kind==='simulator'?'ri-btn ri-btn-primary':'ri-btn ri-btn-outline'} aria-pressed={kind==='simulator'} onClick={()=>{setPage(1);setKind('simulator')}}>Package simulator</button><button className={kind==='gateway'?'ri-btn ri-btn-primary':'ri-btn ri-btn-outline'} aria-pressed={kind==='gateway'} onClick={()=>{setPage(1);setKind('gateway')}}>Legacy test gateway</button></div><p className="text-sm text-muted">All records here are simulated. No real payment or refund occurred.</p>
      {error ? <p role="alert">{tx(error)} <button className="underline" onClick={()=>setRetry(v=>v+1)}>{tx("Retry")}</button></p>
        : <p role="status">{!data?tx('Loading test records…'):data.records.length?tx('Page')+' '+page:tx('No test payment records found.')}</p>}
      {data?.records.map(row=><article key={row.booking} className="ri-panel space-y-2">
        <h2 className="text-xl font-semibold"><a className="underline" href={'/bookings?id='+row.booking} lang="en">{row.title}</a></h2>
        <p>{tx("Trip date")} {row.trip_date} IST · {tx("Demo booking")}{row.cancelled?' '+tx('cancelled'):''}</p>
        <p className="font-semibold">{inr(Number(row.paise))} INR · {tx(labels[row.state])}</p>
        {row.expired && <p>{tx("Test checkout expired or closed.")}</p>}
      </article>)}
      {data&&(data.more||page>1)&&<nav aria-label={tx("History pages")} className="flex justify-between">
        <button className="underline disabled:opacity-40" disabled={page===1} onClick={()=>setPage(page-1)}>{tx("Previous")}</button>
        <button className="underline disabled:opacity-40" disabled={!data?.more} onClick={()=>setPage(page+1)}>{tx("Next")}</button>
      </nav>}
    </main>
  </>
}
