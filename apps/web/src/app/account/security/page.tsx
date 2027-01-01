'use client'
import { Header } from '@/components/Header';import {AccountSectionNav} from '@/components/AccountSectionNav'
import {useLocale} from '@/lib/locale'
import {accountText} from '@/features/accountLocale'
import {deadlineRead} from '@/lib/deadlineRead'

import { useEffect, useState } from 'react'

type Security = {has_password:boolean,others:number,created_at:string,expires_at:string}
const endpoint='/api/auth/security'
const field='mt-1 block w-full rounded border border-ink/25 p-3'
const button='rounded-lg bg-brand px-4 py-3 text-white disabled:opacity-50'
const date=(value:string)=>new Date(value).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})

export default function SecurityPage() {
  const {locale}=useLocale(),tr=(s:string)=>accountText(locale,s)
  const [data,setData]=useState<Security>()
  const [version,reload]=useState(0)
  const [busy,setBusy]=useState(true)
  const [message,setMessage]=useState('')
  const [error,setError]=useState('')
  useEffect(()=>{
    const controller=new AbortController()
    const {signal}=controller
    setBusy(true)
    setError('')
    deadlineRead(endpoint,{cache:'no-store',signal},async response=>{
      if (response.status===401) {location.replace('/login?returnTo=/account/security');return}
      if (response.status===403) {location.replace('/account');return}
      if (!response.ok) throw Error()
      const details=await response.json()
      if (!signal.aborted) setData(details)
    }).catch(()=>{if (!signal.aborted) setError('Unable to load security settings. Refresh to try again.')})
      .finally(()=>{if (!signal.aborted) setBusy(false)})
    return ()=>controller.abort()
  },[version])

  async function save(form?:HTMLFormElement,logout=false) {
    if (busy) return
    setError('')
    setMessage('')
    const fields=form?new FormData(form):null
    if (fields && fields.get('newPassword')!==fields.get('confirm')) {
      setError('New passwords must match.')
      return
    }
    setBusy(true)
    try {
      const body=fields?{currentPassword:fields.get('currentPassword'),newPassword:fields.get('newPassword')}
        :logout?{}:{action:'revokeOthers'}
      const res=await fetch(logout?'/api/auth/logout':endpoint,{method:'POST',redirect:'error',
        headers:{'Content-Type':'application/json','X-Travel-Request':'1'},body:JSON.stringify(body)})
      if (res.status===401 || (logout && res.ok)) {location.replace('/login');return}
      if (!res.ok) {
        setError(res.status===429?'Too many attempts. Wait one minute.':
          res.status===409?'Your session changed. Sign in again.':
          res.status===403?'Unable to verify the current password or session.':
          'Check that the new password is different and meets the length requirements.')
        return
      }
      form?.reset()
      setMessage(form?'Password changed. Other sessions signed out.':'Other sessions signed out.')
      reload(v=>v+1)
    } catch {setError('Could not confirm the change. Refresh or sign in again.')}
    finally {setBusy(false)}
  }

  return <><Header/><main lang={locale} id="main-content" tabIndex={-1} className="ri-workflow ri-account-records mx-auto max-w-5xl px-5 py-8">
    <AccountSectionNav/>
    <section className="ri-page-lead"><h1>{tr("Account security")}</h1><p>{tr("Manage passwords and active sessions.")}</p></section>
    <p role="status">{busy?'Updating…':message}</p>
    {error && <p role="alert">{tr(error)}</p>}
    <button className="my-4 underline" disabled={busy} onClick={()=>reload(v=>v+1)}>{tr("Refresh sessions")}</button>
    {data && <div className="grid gap-4 md:grid-cols-2"><section className="ri-panel">
      <h2 className="text-xl font-semibold">{tr("This session")}</h2>
      <p>{tr("Started")} {date(data.created_at)} IST</p>
      <p>{tr("Expires")} {date(data.expires_at)} IST</p>
      <p className="my-3">{tr("Other active sessions:")} {data.others}</p>
      <div className="flex flex-wrap gap-4">
        <button className={button} disabled={busy || !data.others} onClick={()=>save()}>{tr("Sign out other sessions")}</button>
        <button className="underline" disabled={busy} onClick={()=>save(undefined,true)}>{tr("Sign out here")}</button>
      </div>
      </section><section className="ri-panel"><h2 className="text-xl font-semibold">{tr("Password")}</h2>
      {data.has_password?<form method="post" onSubmit={e=>{e.preventDefault();void save(e.currentTarget)}}>
        <fieldset className="grid gap-4 py-4" disabled={busy}>
          <p>{tr("Use a different password of 8-128 characters. Longer passwords are stronger. Changing it signs out all other sessions.")}</p>
          {['currentPassword','newPassword','confirm'].map((name,i)=><label key={name}>
            {tr(['Current password','New password','Confirm new password'][i])}
            <input className={field} type="password" name={name} required minLength={8} maxLength={128}
              autoComplete={i?'new-password':'current-password'}/>
          </label>)}
          <button className={button}>{tr("Change password")}</button>
        </fieldset>
      </form>:<p>{tr("This account uses Google sign-in. Adding a password is unavailable.")}</p>}
      <p className="mt-3 text-muted">{tr("Password reset and recovery delivery are disabled.")}</p>
    </section></div>}
  </main></>
}
