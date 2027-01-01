'use client'
import {StaffText,StaffLocaleControl} from '@/features/StaffText'

import { useEffect, useState } from 'react'
import type { ReviewDecision, ReviewProfile } from '../../../../contracts/partner'

const endpoint = '/api/auth/workspace/partner-applications'
const labels:Record<ReviewDecision,string> = {
  request_revisions:'Request revisions',
  simulated_accepted:'Simulated accepted',
  simulated_declined:'Simulated declined',
}

export function ReviewQueue() {
  const [rows,setRows] = useState<ReviewProfile[]>()
  const [selected,setSelected] = useState<ReviewProfile>()
  const [error,setError] = useState('')
  const [notice,setNotice] = useState('')
  const [busy,setBusy] = useState(false)
  const [reload,setReload] = useState(0)

  useEffect(()=>{
    const controller = new AbortController()
    const {signal} = controller
    async function load() {
      try {
        const response = await fetch(endpoint,{signal,cache:'no-store'})
        if (!response.ok) throw new Error()
        const data = await response.json()
        if (!signal.aborted) setRows(data)
      } catch { if (!signal.aborted) setError('Queue unavailable. Check your admin session and retry.') }
    }
    void load()
    return ()=>controller.abort()
  },[reload])

  function refresh() {
    setSelected(undefined)
    setRows(undefined)
    setError('')
    setReload(n=>n+1)
  }

  async function openProfile(id:string) {
    if (busy) return
    setBusy(true)
    setNotice('')
    try {
      const response = await fetch(endpoint+'?id='+encodeURIComponent(id),{cache:'no-store'})
      if (!response.ok) throw new Error()
      const [profile] = await response.json()
      setSelected(profile)
    } catch { setError('Submission unavailable. Reload to check the queue.') }
    finally { setBusy(false) }
  }

  async function decide(decision:ReviewDecision) {
    if (busy || !selected || selected.decision) return
    if (!window.confirm('Record “'+labels[decision]+'” for revision '+selected.revision+'? This local entry cannot be changed.')) return
    setBusy(true)
    setNotice('')
    try {
      const response = await fetch(endpoint,{
        method:'POST',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},
        body:JSON.stringify({id:selected.id,revision:selected.revision,decision}),
      })
      if (response.status===409) {
        setError('This submission changed or already has a decision. Reload before reviewing again.')
        return
      }
      if (!response.ok) throw new Error()
      setNotice('Simulation recorded for revision '+selected.revision+'.')
      refresh()
    } catch { setError('Could not confirm the change. Reload to check the queue.') }
    finally { setBusy(false) }
  }

  return <main id="main-content" tabIndex={-1} className="ri-workflow mx-auto max-w-3xl px-5 py-10">
    <a href="/workspace/admin" className="text-brand underline">Administration workspace</a>
    <h1 className="my-5 text-3xl font-semibold"><StaffText text={"Demo partner applications"}/></h1>
    <p>Local simulation only. No business approval, activation, contract, role change or notification.</p>
    <p role="status" className="my-4">{busy?'Working…':!rows && !error?'Loading submissions…':notice}</p>
    {error && <p role="alert"><StaffText text={error}/></p>}
    <button className="my-3 underline" disabled={busy || (!rows && !error)} onClick={()=>{setNotice('');refresh()}}><StaffText text={"Reload queue"}/></button>
    {!error && selected && <section className="space-y-4 border-t border-ink/20 py-5 wrap-anywhere">
      <h2 className="text-xl font-semibold">{selected.organization} · Revision {selected.revision}</h2>
      <p>{selected.region} · {selected.services.join(', ')}</p>
      <p>{selected.profile}</p>
      {selected.decision ? <p>Recorded: {labels[selected.decision]}</p> :
        <div className="flex flex-wrap gap-3">
          {(Object.keys(labels) as ReviewDecision[]).map(key=>
            <button key={key} disabled={busy} className="rounded-lg border border-brand px-4 py-3 text-brand" onClick={()=>decide(key)}>{labels[key]}</button>)}
        </div>}
      <button className="underline" disabled={busy} onClick={refresh}><StaffText text={"Back to queue"}/></button>
    </section>}
    {!error && !selected && rows && (rows.length ? <ul className="divide-y divide-ink/15">
      {rows.map(row=><li key={row.id} className="py-4">
        <button className="text-left font-semibold text-brand underline wrap-anywhere" disabled={busy} onClick={()=>openProfile(row.id)}>{row.organization} · Revision {row.revision}</button>
        <p>{row.region} · {row.decision ? labels[row.decision] : 'Awaiting simulated review'}</p>
      </li>)}
    </ul> : <p>No submitted demo applications.</p>)}
  </main>
}
