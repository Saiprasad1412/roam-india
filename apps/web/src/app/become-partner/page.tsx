'use client'
import {useLocale} from '@/lib/locale'
import {publicExtrasText} from '@/features/publicExtrasLocale'

import { useEffect, useState } from 'react'
import { Header } from '@/components/Header'
import type { PartnerApplication, Service } from '../../../../../contracts/partner'

const endpoint = '/api/auth/partner-application'
const categories:Service[] = ['Tour packages','Hotel','Transport','Guide','Restaurant']
const field = 'mt-1 block w-full rounded-lg border border-ink/25 bg-white p-3'
const button = 'cursor-pointer rounded-lg bg-brand px-5 py-3 font-semibold text-white disabled:opacity-60'
const login = () => location.replace('/login?returnTo=/become-partner')
const labels = {draft:'Draft',submitted:'Submitted for simulated review',withdrawn:'Withdrawn'}

export default function Page() {
 const {locale}=useLocale(),tr=(text:string)=>publicExtrasText(locale,text)

  const [application,setApplication] = useState<PartnerApplication|null>()
  const [editing,setEditing] = useState(false)
  const [guest,setGuest] = useState(false)
  const [busy,setBusy] = useState(false)
  const [notice,setNotice] = useState('')
  const [error,setError] = useState('')

  useEffect(()=>{
    const controller = new AbortController()
    async function load() {
      try {
        const response = await fetch(endpoint,{cache:'no-store',signal:controller.signal})
        if(response.status===401){if(!controller.signal.aborted){setGuest(true);setApplication(undefined)}return}
        setGuest(false)
        if (!response.ok) throw new Error()
        const [item] = await response.json()
        setApplication(item ?? null)
      } catch { if (!controller.signal.aborted) setError('Customer application unavailable.') }
    }
    void load()
    return ()=>controller.abort()
  },[])

  async function save(action:'create'|'edit'|'submit'|'withdraw'|'reopen',data?:FormData) {
    if (busy) return
    setBusy(true)
    setError('')
    setNotice('')
    const fields = data && {organization:data.get('organization'),region:data.get('region'),
      profile:data.get('profile'),services:data.getAll('services')}
    try {
      const response = await fetch(endpoint,{
        method:'POST',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},
        body:JSON.stringify({action,fields,id:application?.id,revision:application?.revision}),
      })
      if (response.status===401) return login()
      if (response.status===400) {
        setError('Check lengths and service choices. Use letters and simple punctuation only. Remove numbers, links and sensitive details.')
        return
      }
      if (response.status===409) { setError('This version is out of date. Reload before continuing.'); return }
      if (!response.ok) throw new Error()
      const [item]:PartnerApplication[] = await response.json()
      setApplication(item)
      setEditing(false)
      setNotice(item.status==='draft'?'Draft saved.':labels[item.status]+'.')
    } catch { setError('Could not confirm the change. Reload to check the current status.') }
    finally { setBusy(false) }
  }

  return <>
    <Header/>
    <main lang={locale} id="main-content" tabIndex={-1} className="ri-workflow mx-auto max-w-2xl px-5 py-10">
      <a className="text-brand underline" href="/account">{tr("Your account")}</a>
      <h1 className="mt-6 text-3xl font-semibold">{tr("Partner application · Demo")}</h1>
      <p className="my-4">{tr("Use a fictional organization only. No reviewer is contacted. This simulation does not verify a business, create a contract or grant workspace access.")}</p>
      <p role="status">{busy?tr('Saving…'):tr(notice) || (!guest && application===undefined && !error?tr('Loading…'):'')}</p>
      {error && <p role="alert" className="my-3">{tr(error)} <button className="underline" onClick={()=>location.reload()}>{tr("Reload")}</button></p>}
      {guest&&<section className="space-y-5">
        <div className="ri-panel"><p className="ri-eyebrow">{tr("Work with Roam India")}</p><h2 className="text-2xl font-semibold">{tr("Bring your local expertise to travellers.")}</h2><p className="my-3">{tr("Explore how a future travel partnership could work, from accommodation and transport to regional tours, guides and dining.")}</p><div className="grid grid-cols-2 gap-3">{categories.map(item=><div key={item} className="rounded-xl bg-canvas p-3 font-semibold">{tr(item)}</div>)}</div></div>
        <div className="ri-panel"><h2 className="text-xl font-semibold">{tr("How the demo application works")}</h2><ol className="my-4 space-y-3"><li><strong>{tr("1. Sign in")}</strong> {tr("to create a private application draft.")}</li><li><strong>{tr("2. Describe")}</strong> {tr("a fictional organization, its region and service categories.")}</li><li><strong>{tr("3. Review")}</strong> {tr("and submit only for simulated assessment. No actual onboarding, approval or contract is created.")}</li></ol><a href="/login?returnTo=%2Fbecome-partner" className="ri-btn ri-btn-primary">{tr("Sign in to create an application")}</a></div>
      </section>}
      {application && !editing && <section className="mt-6 space-y-4 wrap-anywhere">
        <h2 className="text-2xl font-semibold">{application.organization}</h2>
        <p className="font-semibold text-brand">{tr(labels[application.status])}</p>
        {application.status==='submitted' && application.decision && <p role="status">
          {tr('Local simulation:')} {tr(application.decision==='request_revisions'
            ? 'Revisions requested. Withdraw and reopen to make changes.'
            : application.decision==='simulated_accepted' ? 'Simulated accepted. No approval or access granted.' : 'Simulated declined. No business decision was made.')}
        </p>}
        <p>{tr("Operating region:")} {application.region}</p>
        <p>{tr('Services:')} {application.services.map(tr).join(', ')}</p>
        <p>{application.profile}</p>
        <p className="text-sm text-muted">{tr("Last updated")} {new Date(application.updated_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})} IST</p>
        <div className="flex flex-wrap items-center gap-5">
          {application.status==='draft' && <>
            <button className="underline" disabled={busy} onClick={()=>{setEditing(true);setNotice('')}}>{tr("Edit draft")}</button>
            <button className={button} disabled={busy} onClick={()=>save('submit')}>{tr("Submit for simulated review")}</button>
          </>}
          {application.status==='submitted' && <button className={button} disabled={busy} onClick={()=>save('withdraw')}>{tr("Withdraw application")}</button>}
          {application.status==='withdrawn' && <button className={button} disabled={busy} onClick={()=>save('reopen')}>{tr("Reopen as draft")}</button>}
        </div>
      </section>}
      {(application===null || editing) && <form method="post" className="mt-6 grid gap-5" onSubmit={event=>{
        event.preventDefault()
        void save(application?'edit':'create',new FormData(event.currentTarget))
      }}>
        <p>{tr("Use letters and simple punctuation. Leave out contact details, links, identification numbers, financial data and documents.")}</p>
        <label>{tr("Fictional organization (2–80 characters)") }
          <input required autoComplete="off" name="organization" className={field} minLength={2} maxLength={80} defaultValue={application?.organization}/>
        </label>
        <label>{tr("Operating region (2–60 characters)") }
          <input required name="region" className={field} minLength={2} maxLength={60} defaultValue={application?.region}/>
        </label>
        <fieldset><legend>{tr("Services (choose at least one)")}</legend>
          {categories.map(category=><label key={category} className="flex items-center gap-3 py-2">
            <input className="size-5 accent-brand" name="services" value={category} type="checkbox"
              defaultChecked={application?.services.includes(category)}/>{tr(category)}
          </label>)}
        </fieldset>
        <label>{tr("Short profile (10–400 characters, single line)") }
          <input required className={field} name="profile" minLength={10} maxLength={400} defaultValue={application?.profile}/>
        </label>
        <button className={button} disabled={busy}>{tr("Save draft")}</button>
        {editing && <button type="button" className="underline" disabled={busy} onClick={()=>{setEditing(false);setError('')}}>{tr("Cancel edits")}</button>}
      </form>}
    </main>
  </>
}
