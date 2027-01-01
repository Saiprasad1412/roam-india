'use client'
import {StaffText,StaffLocaleControl} from '@/features/StaffText'

import { useEffect, useState } from 'react'
import type { DemoReport } from '../../../../contracts/finance'

const format = (value:string) => BigInt(value).toLocaleString('en-IN')
const field = 'mt-1 block w-full min-w-0 rounded-lg border border-ink/25 bg-white p-3'

export function FinanceReport() {
  const [request,setRequest] = useState({query:''})
  const [report,setReport] = useState<DemoReport>()
  const [error,setError] = useState('')
  const [from,setFrom] = useState('')
  const [to,setTo] = useState('')
  const [today,setToday] = useState('')
  const [loading,setLoading] = useState(true)

  useEffect(()=>{
    const controller = new AbortController()
    const {signal} = controller
    async function load() {
      setLoading(true)
      setError('')
      setReport(undefined)
      try {
        const res = await fetch('/api/auth/workspace/finance/demo-report'+request.query,{signal,cache:'no-store'})
        if (signal.aborted) return
        if (res.status===401) { location.replace('/workspace/login'); return }
        if (res.status===400) { setError('Choose an inclusive period of 1–366 days ending today or earlier in India.'); return }
        if (res.status===403) { setError('Finance workspace access required.'); return }
        if (!res.ok) throw new Error()
        const data:DemoReport = await res.json()
        if (signal.aborted) return
        setFrom(data.from)
        setTo(data.to)
        setToday(data.today)
        setReport(data)
      } catch { if (!signal.aborted) setError('Report unavailable. Please retry.') }
      finally { if (!signal.aborted) setLoading(false) }
    }
    void load()
    return ()=>controller.abort()
  },[request])

  return <main id="main-content" tabIndex={-1} className="ri-workflow mx-auto max-w-3xl px-5 py-10">
    <a className="text-brand underline" href="/workspace/finance"><StaffText text={"Finance workspace"}/></a>
    <h1 className="my-5 text-3xl font-semibold"><StaffText text={"Simulated booking report"}/></h1>
    <p><StaffText text={"Demo records only. Amounts are hypothetical booking snapshots in whole INR. No money was collected or paid out."}/></p>
    <p className="mt-3 text-muted">Filter by creation date in India (IST), including both dates. Each record appears once under its current status, even if cancelled later.</p>
    <form className="my-6 grid items-end gap-4 sm:grid-cols-3" onSubmit={event=>{
      event.preventDefault()
      setRequest({query:'?'+new URLSearchParams({from,to})})
    }}>
      <label><StaffText text={"From"}/><input className={field} type="date" required min="2000-01-01" max={today || undefined}
        value={from} disabled={loading} onChange={e=>setFrom(e.target.value)}/></label>
      <label><StaffText text={"Through"}/><input className={field} type="date" required min={from || '2000-01-01'} max={today || undefined}
        value={to} disabled={loading} onChange={e=>setTo(e.target.value)}/></label>
      <button disabled={loading} className="cursor-pointer rounded-lg bg-brand px-4 py-3 font-semibold text-white"><StaffText text={"Apply dates"}/></button>
      <button type="button" className="cursor-pointer text-left text-brand underline" disabled={loading}
        onClick={()=>setRequest({query:''})}><StaffText text={"Last 30 days"}/></button>
      <span className="text-sm text-muted sm:col-span-2"><StaffText text={"Maximum 366 days"}/></span>
    </form>
    {loading && <p role="status">Loading report…</p>}
    {error && <p role="alert">{error} <button className="underline" onClick={()=>setRequest({...request})}><StaffText text={"Retry"}/></button></p>}
    {report && <section aria-live="polite">
      <h2 className="mb-3 font-semibold">{report.from} through {report.to} IST</h2>
      {report.records==='0' && <p><StaffText text={"No simulated bookings were created in this period."}/></p>}
      <table className="mt-4 w-full table-fixed text-right text-sm wrap-anywhere sm:text-base [&_th]:py-3 [&_td]:py-3">
        <caption className="sr-only">Simulated booking counts and hypothetical totals by current status</caption>
        <thead><tr><th scope="col" className="text-left"><StaffText text="Status"/></th><th scope="col"><StaffText text="Records"/></th><th scope="col"><StaffText text={"Hypothetical INR"}/></th></tr></thead>
        <tbody>{[['Active',report.active,report.active_inr],['Cancelled',report.cancelled,report.cancelled_inr]].map(([label,count,total])=>
          <tr key={label} className="border-t border-ink/20">
            <th scope="row" className="text-left"><StaffText text={label}/></th><td>{format(count)}</td><td>₹{format(total)}</td>
          </tr>)}</tbody>
        <tfoot><tr className="border-t border-ink/30 font-bold">
          <th scope="row" className="text-left"><StaffText text={"All records"}/></th><td>{format(report.records)}</td><td>₹{format(report.combined_inr)}</td>
        </tr></tfoot>
      </table>
      <p className="mt-3 text-sm text-muted">All records includes cancelled simulations at their original demo amounts. This is not revenue or a payment balance.</p>
    </section>}
  </main>
}
