'use client'

import { useEffect, useRef, useState } from 'react'
import type { Departure, Hold } from '../../../../contracts/holds'

const button = 'rounded-lg bg-brand px-4 py-2 font-semibold text-white disabled:opacity-50'
const expiry = (v:string)=>new Date(v).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})

export function DepartureHolds({slug}:{slug?:string}) {
  const [rows,setRows] = useState<(Departure|Hold)[]>([])
  const [busy,setBusy] = useState(true)
  const [error,setError] = useState('')
  const [notice,setNotice] = useState('')
  const [version,reload] = useState(0)
  const pending = useRef(new Map<string,string>())
  const endpoint = '/api/auth/holds'
  function guest() {
    location.assign('/login?returnTo='+encodeURIComponent(slug?'/packages/'+slug:'/holds'))
  }
  useEffect(()=>{
    const controller = new AbortController()
    const {signal} = controller
    setBusy(true)
    fetch(slug?'/api/departures/'+slug:endpoint,{signal,cache:'no-store'})
      .then(async res=>{
        if (res.status===401) {guest();return}
        if (!res.ok) throw Error()
        const data = await res.json()
        if (!signal.aborted) {setRows(data);setError('')}
      }).catch(()=>{if (!signal.aborted) setError('Could not load demo inventory. Please refresh.')})
      .finally(()=>{if (!signal.aborted) setBusy(false)})
    return ()=>controller.abort()
  },[slug,version])

  async function change(id:string,seats?:number) {
    const tag = id+':'+seats
    const key = pending.current.get(tag) ?? crypto.randomUUID()
    pending.current.set(tag,key)
    setBusy(true)
    setNotice('')
    try {
      const res = await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},
        body:JSON.stringify(seats?{action:'create',id,seats,key}:{action:'release',id})})
      if (res.status===401) {guest();return}
      if (!res.ok) throw Error()
      const [hold]:Hold[] = await res.json()
      pending.current.delete(tag)
      setNotice(hold.status==='active'?'Demo hold expires '+expiry(hold.expires)+' IST.':'Demo hold status: '+hold.status)
      reload(v=>v+1)
    } catch {
      setError('Could not confirm this change. Check My demo holds and refresh before retrying.')
      setBusy(false)
    }
  }

  return <section className="mt-8 border-t border-ink/15 py-6">
    {slug && <h2 className="text-xl font-semibold">Demo departures</h2>}
    <p className="my-3">Fictional seats only. Holds last up to ten minutes or until departure day starts in India. No real reservation, payment or booking.</p>
    <a className="text-brand underline" href={slug?'/holds':'/packages'}>{slug?'My demo holds':'Browse packages'}</a>
    <button className="ml-5 underline" disabled={busy} onClick={()=>{setNotice('');reload(v=>v+1)}}>Refresh</button>
    <p role="status">{busy?'Updating…':notice}</p>
    {error && <p role="alert">{error}</p>}
    {!busy && !error && !rows.length && <p>{slug?'No upcoming demo departures.':'No demo holds yet.'}</p>}
    {!error && <ul className="divide-y divide-ink/15">{rows.map(row=><li className="py-4" key={row.id}>
      {'remaining' in row ? <form className="flex flex-wrap items-center gap-4" onSubmit={e=>{
        e.preventDefault()
        void change(row.id,Number(new FormData(e.currentTarget).get('seats')))
      }}>
        <strong>{row.date} IST · {row.remaining} demo seats left</strong>
        {row.remaining>0 && <>
          <label>Seats <input className="w-20 rounded border p-2" type="number" min={1} max={Math.min(12,row.remaining)}
            name="seats" required defaultValue={1} disabled={busy}/></label>
          <button className={button} disabled={busy}>Hold demo seats<span className="sr-only"> for {row.date}</span></button>
        </>}
      </form> : <>
        <strong>{row.title ?? 'Unavailable tour'} · {row.date} IST</strong>
        <p>{row.seats} seats · {row.status==='test_allocated'?'TEST allocation · No real reservation':row.status+' at last refresh · Expiry '+expiry(row.expires)+' IST'}</p>
        {['active','unavailable'].includes(row.status) && <button className={button} disabled={busy}
          onClick={()=>change(row.id)}>Release demo hold<span className="sr-only"> for {row.date}</span></button>}
      </>}
    </li>)}</ul>}
  </section>
}
