'use client'
import {StaffText,StaffLocaleControl} from '@/features/StaffText'

import { useEffect, useState } from 'react'
import type { CaseSummary, CaseThread } from '../../../../contracts/support'

const endpoint = '/api/auth/workspace/support/demo-cases'
const button = 'rounded-md bg-brand px-4 py-2 font-semibold text-white disabled:opacity-50'
const date = (v:string)=>new Date(v).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})

async function request(url:string,body?:object) {
  const response = await fetch(url,{cache:'no-store',...(body && {
    method:'POST',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},body:JSON.stringify(body)
  })})
  if (!response.ok) throw response.status
  return response.json()
}

export function DemoCases() {
  const [queue,setQueue] = useState<CaseSummary[]>([])
  const [active,setActive] = useState<(CaseThread & {reference:string})>()
  const [busy,setBusy] = useState(true)
  const [error,setError] = useState('')
  const [message,setMessage] = useState('')

  async function load(reference?:string,change?:object,signal?:AbortSignal) {
    setBusy(true)
    setError('')
    try {
      if (change) await request(endpoint,change)
      if (reference) {
        const [thread] = await request(endpoint+'?reference='+reference)
        setActive({...thread,reference})
      } else {
        const rows = await request(endpoint)
        if (signal?.aborted) return
        setQueue(rows)
        setActive(undefined)
      }
      setMessage('')
    } catch (status) {
      if (signal?.aborted) return
      if (status!==400) setActive(undefined)
      setError(status===400 ? 'Use fictional words and simple punctuation only. Remove numbers and private details.'
        : status===404 || status===409 ? 'This case has changed or is no longer available.'
        : 'Unable to verify case access or save changes. Check the queue before trying again.')
    } finally {
      if (!signal?.aborted) setBusy(false)
    }
  }
  useEffect(()=>{
    const controller = new AbortController()
    void load(undefined,undefined,controller.signal)
    return ()=>controller.abort()
  },[])

  return <main id="main-content" tabIndex={-1} className="ri-workflow mx-auto max-w-3xl px-5 py-10 text-ink">
    <a className="text-brand underline" href="/workspace/support">Support workspace</a>
    <h1 className="my-4 text-3xl font-semibold"><StaffText text={"Demo cases"}/></h1>
    <p>No customer or agent is contacted. Responses appear only in the local simulation.</p>
    {busy && <p role="status">Loading case data…</p>}
    {error && <p role="alert" className="my-4"><StaffText text={error}/></p>}
    <button className="my-5 text-brand underline" disabled={busy} onClick={()=>load()}>
      {active?'Back to queue':'Refresh queue'}</button>
    {active ? <section>
      <h2 className="wrap-anywhere text-xl font-semibold">{active.subject}</h2>
      <p>Case {active.reference} · Customer messages and your own responses</p>
      <ol className="divide-y divide-ink/15">
        {active.messages.map((entry,index)=><li key={index} className="py-4">
          <strong>{entry.simulated?'Simulated support response':'Customer'}</strong> · {date(entry.created_at)} IST
          <p className="whitespace-pre-wrap wrap-anywhere">{entry.message}</p>
        </li>)}
      </ol>
      <form onSubmit={event=>{
        event.preventDefault()
        void load(active.reference,{action:'reply',reference:active.reference,claim:active.claim,message})
      }}>
        <label className="block">Simulated response · Fictional text only, no names, numbers, links or personal details
          <input className="my-3 block w-full rounded border p-3" required maxLength={600} value={message}
            disabled={busy} onChange={event=>setMessage(event.target.value)}/>
        </label>
        <button className={button} disabled={busy || !message.trim()}><StaffText text={"Record simulated response"}/></button>
        <button type="button" className="p-3 underline" disabled={busy}
          onClick={()=>load(undefined,{action:'release',reference:active.reference,claim:active.claim})}>Release case</button>
      </form>
    </section> : !error && !busy && [true,false].map(mine=>{
      const rows = queue.filter(item=>item.mine===mine)
      return <section key={String(mine)} className="mb-8">
        <h2 className="text-xl font-semibold">{mine?'My assigned cases':'Unassigned cases'}</h2>
        {!rows.length && <p>No open cases here.</p>}
        <ul>{rows.map(({reference,category,created_at})=><li key={reference}
          className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/15 py-4">
          <div>{category} · {date(created_at)} IST<p className="wrap-anywhere text-sm">{reference}</p></div>
          <button className={button} onClick={()=>load(reference,mine?undefined:{action:'claim',reference})}>
            {mine?'View':'Claim'}<span className="sr-only"> case {reference}</span></button>
        </li>)}</ul>
      </section>
    })}
  </main>
}
