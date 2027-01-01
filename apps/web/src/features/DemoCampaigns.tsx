'use client'
import {StaffText,StaffLocaleControl} from '@/features/StaffText'

import { useEffect, useState } from 'react'
import type { Campaign } from '../../../../contracts/campaigns'

const endpoint = '/api/auth/workspace/marketing/demo-campaigns'
const field = 'mt-1 block w-full rounded border p-2'
const button = 'rounded bg-brand px-4 py-2 font-semibold text-white disabled:opacity-50'

export function DemoCampaigns() {
  const [rows,setRows] = useState<Campaign[]>([])
  const [selected,setSelected] = useState<Campaign|null>()
  const [busy,setBusy] = useState(true)
  const [error,setError] = useState('')

  async function load(change?:object,signal?:AbortSignal) {
    setBusy(true)
    setError('')
    try {
      if (change) {
        const result = await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},
          body:JSON.stringify(change)})
        if (!result.ok) throw result.status
        setSelected(undefined)
      }
      const response = await fetch(endpoint,{cache:'no-store',signal})
      if (!response.ok) throw response.status
      setRows(await response.json())
    } catch (status) {
      if (signal?.aborted) return
      if (status!==400) {
        setRows([])
        setSelected(undefined)
      }
      setError(status===400?'Check the fields. Use fictional words and simple punctuation only.'
        :status===409?'Draft changed. Refresh to see its latest revision.'
        :'Unable to verify your drafts. Refresh before retrying.')
    } finally {
      if (!signal?.aborted) setBusy(false)
    }
  }
  useEffect(()=>{
    const controller = new AbortController()
    void load(undefined,controller.signal)
    return ()=>controller.abort()
  },[])

  return <main id="main-content" tabIndex={-1} className="ri-workflow mx-auto max-w-3xl px-5 py-10 text-ink">
    <a href="/workspace/marketing" className="text-brand underline">Marketing workspace</a>
    <h1 className="my-4 text-3xl font-semibold"><StaffText text={"Private demo campaigns"}/></h1>
    <p>Travel planning only. Dates and channels are notes. Nothing is scheduled, sent, published or shared for review.</p>
    {busy && <p role="status">Updating drafts…</p>}
    {error && <p role="alert" className="my-4"><StaffText text={error}/></p>}
    {selected!==undefined ? <form className="my-6" onSubmit={event=>{
      event.preventDefault()
      const fields = Object.fromEntries(new FormData(event.currentTarget))
      void load({...(selected?{action:'edit',id:selected.id,revision:selected.revision}:{action:'create'}),
        demo:true,fields:{...fields,planned:fields.planned || null}})
    }}>
      <fieldset disabled={busy} className="grid gap-4">
        <legend className="mb-3 text-xl font-semibold">{selected?'Edit draft':'New draft'}</legend>
        <p>Fictional words only. Omit personal details, numbers, links, targeting and promotions.</p>
        <label>Campaign name<input required minLength={3} maxLength={90} className={field} name="title" defaultValue={selected?.title}/></label>
        <label>Demo category<select name="category" className={field} defaultValue={selected?.category}>
          <option>Nature</option><option>Heritage</option><option>Backwaters</option></select></label>
        <label>Objective<select name="objective" className={field} defaultValue={selected?.objective}>
          <option>Discovery</option><option>Trip inspiration</option></select></label>
        <label>Channel plan<select name="channel" className={field} defaultValue={selected?.channel}>
          <option>Website</option><option>Email</option><option>Social</option></select></label>
        <label>Fictional copy · up to 400 characters<input required minLength={3} maxLength={400} className={field} name="copy_text" defaultValue={selected?.copy_text}/></label>
        <label>Planning date (optional)<input type="date" min="2000-01-01" max="2100-12-31" name="planned" className={field} defaultValue={selected?.planned ?? ''}/></label>
        <button className={button}><StaffText text={"Save draft"}/></button>
        <button type="button" onClick={()=>{setSelected(undefined);setError('')}}><StaffText text={"Cancel"}/></button>
      </fieldset>
    </form> : <>
      <div className="my-6 flex gap-4">
        {!error && <button disabled={busy} className={button} onClick={()=>setSelected(null)}><StaffText text={"New draft"}/></button>}
        <button disabled={busy} className="underline" onClick={()=>load()}><StaffText text={"Refresh"}/></button>
      </div>
      {!busy && !error && !rows.length && <p>No demo campaigns yet.</p>}
      {rows.map(item=>{
        const transition = (action:string)=>load({action,id:item.id,revision:item.revision})
        return <article key={item.id} className="border-t border-ink/15 py-5 wrap-anywhere">
          <h2 className="text-xl font-semibold">{item.title}</h2>
          <p>{item.status.replaceAll('-',' ')} · Revision {item.revision}</p>
          <p>{item.category} · {item.objective} · {item.channel} plan {item.planned && ' · '+item.planned}</p>
          <p className="my-3">{item.copy_text}</p>
          <fieldset disabled={busy} className="flex flex-wrap gap-4 text-brand underline">
            <legend className="sr-only">Actions for {item.title}</legend>
            {item.status==='draft' && <>
              <button onClick={()=>setSelected(item)}><StaffText text={"Edit"}/></button>
              <button onClick={()=>transition('ready')}>Mark ready for local review</button>
            </>}
            {item.status==='archived'?<button onClick={()=>transition('reopen')}>Reopen draft</button>
              :<button onClick={()=>transition('archive')}><StaffText text={"Archive"}/></button>}
          </fieldset>
        </article>
      })}
    </>}
  </main>
}
