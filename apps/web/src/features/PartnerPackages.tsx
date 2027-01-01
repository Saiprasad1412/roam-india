'use client'
import {StaffText,StaffLocaleControl} from '@/features/StaffText'

import { useEffect, useState } from 'react'
import type { Proposal, ProposalFields } from '../../../../contracts/proposals'
import { money } from './tours'

const endpoint = '/api/auth/workspace/partner/packages'
const labels = {
  title:'Fictional title',destination:'Destination',region:'Region',pickup:'Pickup city',
  days:'Duration in days',price_inr:'Whole INR per person',inclusions:'Inclusions',
  exclusions:'Exclusions',stay:'Stay',meals:'Meals',transport:'Local transport',guide:'Guide',
} satisfies Record<keyof ProposalFields,string>
const keys = Object.keys(labels) as (keyof ProposalFields)[]
const button = 'cursor-pointer rounded-lg bg-brand px-4 py-3 font-semibold text-white disabled:opacity-60'
const link = 'cursor-pointer text-brand underline'

function ProposalForm({item,busy,save,cancel}:{
  item?:Proposal,busy:boolean,save:(fields:ProposalFields)=>void,cancel:()=>void
}) {
  return <form method="post" className="grid gap-4 sm:grid-cols-2" onSubmit={event=>{
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const text = (key:keyof ProposalFields)=>String(data.get(key) ?? '')
    save({
      title:text('title'),destination:text('destination'),region:text('region'),pickup:text('pickup'),
      days:Number(text('days')),price_inr:Number(text('price_inr')),
      inclusions:text('inclusions'),exclusions:text('exclusions'),stay:text('stay'),
      meals:text('meals'),transport:text('transport'),guide:text('guide'),
    })
  }}>
    <h2 className="text-xl font-semibold sm:col-span-2">{item?'Edit draft':'New demo proposal'}</h2>
    <p className="sm:col-span-2">Use fictional details only. Use letters and simple punctuation in text fields. No numbers in text, links, contact details, IDs or financial information. Enter “Excluded” for omitted services.</p>
    {keys.map(key=>{
      const numeric = key==='days'||key==='price_inr'
      const min = numeric?1:['title','inclusions','exclusions'].includes(key)?3:2
      const max = key==='days'?30:key==='price_inr'?1000000:key==='title'?90:
        ['inclusions','exclusions'].includes(key)?250:['destination','pickup','region'].includes(key)?60:80
      return <label key={key}>{labels[key]} ({min}–{max}{numeric?'':' characters'})
        <input name={key} type={numeric?'number':'text'} required autoComplete="off" defaultValue={item?.[key]}
          {...(numeric?{min,max,step:1}:{minLength:min,maxLength:max})}
          className="mt-1 block w-full rounded-lg border border-ink/20 bg-white p-3"/>
      </label>
    })}
    <label className="sm:col-span-2"><input type="checkbox" required/> This is fictional demo information only.</label>
    <button className={button} disabled={busy}><StaffText text={"Save draft"}/></button>
    <button className={link} type="button" disabled={busy} onClick={cancel}><StaffText text={"Cancel"}/></button>
  </form>
}

export function PartnerPackages() {
  const [items,setItems] = useState<Proposal[]>()
  const [item,setItem] = useState<Proposal>()
  const [editing,setEditing] = useState(false)
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const [notice,setNotice] = useState('')
  const [reload,setReload] = useState(0)

  useEffect(()=>{
    const controller = new AbortController()
    const {signal} = controller
    async function load(){
      try {
        const res = await fetch(endpoint,{signal,cache:'no-store'})
        if (!res.ok) throw new Error()
        const data = await res.json()
        if (!signal.aborted) setItems(data)
      } catch { if (!signal.aborted) setError('Proposals unavailable. Check your partner session.') }
    }
    void load()
    return ()=>controller.abort()
  },[reload])

  function reset(){
    setError('')
    setNotice('')
    setItem(undefined)
    setItems(undefined)
    setEditing(false)
    setReload(n=>n+1)
  }

  async function write(action:'create'|'edit'|'submit'|'withdraw'|'reopen',fields?:ProposalFields) {
    if (busy) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const res = await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},
        body:JSON.stringify({action,id:item?.id,revision:item?.revision,...(fields && {fields,demo:true})})})
      if (!res.ok) {
        setError(res.status===409?'This revision is outdated. Reload the list before continuing.':
          res.status===400?'Check the bounds and remove private details, links or digits from text fields.':'Unable to save. Check your session.')
        return
      }
      const [updated]:Proposal[] = await res.json()
      setItem(updated)
      setEditing(false)
      setNotice('Saved locally. Status: '+updated.status+'.')
    } catch { setError('Change unconfirmed. Reload the list before retrying.') }
    finally { setBusy(false) }
  }

  return <main id="main-content" tabIndex={-1} className="ri-workflow mx-auto max-w-3xl px-5 py-10">
    <a className={link} href="/workspace/partner">Partner workspace</a>
    <h1 className="mt-6 text-3xl font-semibold"><StaffText text={"Demo package proposals"}/></h1>
    <p className="my-4">Private local simulation only. Submitting changes the status here. No publication, staff contact, inventory, quote or contract.</p>
    <p role="status">{busy?'Saving…':!items && !error?'Loading proposals…':notice}</p>
    {error && <p role="alert">{error} <button className={link} onClick={reset}><StaffText text={"Reload list"}/></button></p>}
    <div className="mt-5">
      {editing ? <ProposalForm item={item} busy={busy} cancel={()=>{setEditing(false);setError('')}}
        save={fields=>write(item?'edit':'create',fields)}/> : item ? <>
        <button className={link} disabled={busy} onClick={reset}><StaffText text={"All proposals"}/></button>
        <h2 className="my-4 text-xl font-semibold">{item.status} · Revision {item.revision}</h2>
        <dl className="divide-y divide-ink/10">
          {keys.map(key=><div key={key} className="grid grid-cols-[2fr_3fr] gap-4 py-3">
            <dt className="font-semibold">{labels[key]}</dt>
            <dd className="wrap-anywhere">{key==='price_inr'?money(item[key]):item[key]}</dd>
          </div>)}
        </dl>
        <div className="mt-5 flex flex-wrap gap-5">
          {item.status==='draft' && <>
            <button className={link} disabled={busy} onClick={()=>{setEditing(true);setNotice('')}}><StaffText text={"Edit draft"}/></button>
            <button className={button} disabled={busy} onClick={()=>write('submit')}>Submit local proposal</button>
          </>}
          {item.status==='submitted' && <button className={button} disabled={busy} onClick={()=>write('withdraw')}>Withdraw proposal</button>}
          {item.status==='withdrawn' && <button className={button} disabled={busy} onClick={()=>write('reopen')}>Reopen as draft</button>}
        </div>
      </> : items && <>
        <button className={button} onClick={()=>setEditing(true)}>New proposal</button>
        {!items.length && <p className="mt-4">No demo proposals yet.</p>}
        <ul className="divide-y divide-ink/15">
          {items.map(row=><li key={row.id} className="py-5">
            <button className="text-left font-semibold text-brand underline wrap-anywhere" onClick={()=>setItem(row)}>{row.title}</button>
            <p>{row.destination} · {row.days} days · {money(row.price_inr)} per person</p>
            <p>{row.status} · Revision {row.revision} · Updated {new Date(row.updated_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})} IST</p>
          </li>)}
        </ul>
      </>}
    </div>
  </main>
}
