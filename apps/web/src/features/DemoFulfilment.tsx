'use client'
import {StaffText,StaffLocaleControl} from '@/features/StaffText'

import { useEffect, useRef, useState } from 'react'
import type { CheckItem, DemoTask } from '../../../../contracts/fulfilment'

const endpoint = '/api/auth/workspace/ops/demo-fulfilment'
const labels:Record<CheckItem,string> = {
  itinerary:'Itinerary reviewed',
  transport:'Transport planning checked',
  accommodation:'Accommodation planning checked',
}
const keys = Object.keys(labels) as CheckItem[]

export function DemoFulfilment() {
  const [rows,setRows] = useState<DemoTask[]>([])
  const [busy,setBusy] = useState(true)
  const [error,setError] = useState('')
  const [notice,setNotice] = useState('Loading checklist…')
  const active = useRef<AbortController|null>(null)

  async function refresh(change?:{reference:string,item:CheckItem,checked:boolean}) {
    if (change && active.current) return
    active.current?.abort()
    const controller = new AbortController()
    active.current = controller
    const {signal} = controller
    setBusy(true)
    setError('')
    setNotice(change?'Saving local check…':'Loading checklist…')
    try {
      const res = await fetch(endpoint,{
        cache:'no-store',signal,
        ...(change && {method:'POST',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},
          body:JSON.stringify(change)}),
      })
      if (signal.aborted) return
      if (res.status===401) { location.replace('/workspace/login'); return }
      if (!res.ok) {
        setRows([])
        setNotice('')
        setError(res.status===409?'This simulation is no longer active. Reload the queue.':
          res.status===403?'Operations access required.':'Checklist unavailable. Reload to verify the current state.')
        return
      }
      const data:DemoTask[] = await res.json()
      if (signal.aborted) return
      setRows(data)
      setNotice(change?'Local checklist saved.':data.length?'Queue refreshed.':'No active simulated bookings.')
    } catch {
      if (!signal.aborted) {
        setRows([])
        setNotice('')
        setError('Could not confirm the current checklist. Reload before trying again.')
      }
    } finally {
      if (!signal.aborted) {
        active.current=null
        setBusy(false)
      }
    }
  }

  useEffect(()=>{
    void refresh()
    return ()=>active.current?.abort()
  },[])

  return <main id="main-content" tabIndex={-1} className="ri-workflow mx-auto max-w-3xl px-5 py-10">
    <a className="text-brand underline" href="/workspace/ops">Operations workspace</a>
    <h1 className="my-5 text-3xl font-semibold"><StaffText text={"Demo fulfilment checklist"}/></h1>
    <p><StaffText text={"Local simulation only. No supplier is contacted or confirmed. These checks do not reserve or allocate anything."}/></p>
    <div className="my-5 flex flex-wrap items-center justify-between gap-3">
      <p role="status"><StaffText text={notice}/></p>
      <button className="cursor-pointer text-brand underline" disabled={busy} onClick={()=>refresh()}>
        {error?'Retry':'Refresh queue'}
      </button>
    </div>
    {error && <p role="alert"><StaffText text={error}/></p>}
    <ul aria-busy={busy}>
      {rows.map(row=>{
        const count = keys.filter(key=>row[key]).length
        return <li key={row.reference} className="border-t border-ink/20 py-6">
          <h2 className="text-xl font-semibold wrap-anywhere">{row.title}</h2>
          <p className="my-2 text-sm text-muted wrap-anywhere">Simulation · {row.reference}</p>
          <p>{row.trip_date} IST · Party of {row.travelers} · Pickup in {row.pickup}</p>
          <fieldset className="mt-4">
            <legend className="font-semibold">
              <span className="sr-only">{row.title} {row.reference} </span>
              {count===0?'Not started':count===keys.length?'Checklist complete':'In progress'} · {count} of {keys.length}
            </legend>
            {keys.map(item=><label key={item} className="flex min-h-11 items-center gap-3">
              <input className="size-5 accent-brand" type="checkbox" checked={row[item]} aria-disabled={busy}
                onChange={event=>{if (!busy) void refresh({reference:row.reference,item,checked:event.target.checked})}}/>
              {labels[item]}
            </label>)}
          </fieldset>
        </li>
      })}
    </ul>
  </main>
}
