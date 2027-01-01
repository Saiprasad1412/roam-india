'use client'

import { useEffect, useState } from 'react'
import { customerReturn, groups } from '@/lib/customerNavigation'
import { Header } from '@/components/Header'
import {useLocale} from '@/lib/locale'
import {authText} from './authLocale'
import {readCustomerSession} from '@/lib/customerSessionRead'
import { readGuestWishlist, syncGuestWishlist } from '@/lib/guestWishlist'

const messages: Record<number,string> = {
  400: 'Check your name, email and password length.',
  401: 'Email or password is incorrect.',
  403: 'This action is not available for your account.',
  409: 'Registration unavailable for this address. Try signing in.',
  429: 'Too many attempts. Wait a minute and try again.',
}
const unavailable = 'Sorry, the account service is temporarily unavailable. Please try again.'
const field = 'mt-1 block w-full rounded-lg border border-ink/30 bg-white p-3 font-normal'

export function AccountForm({mode}: {mode: 'login' | 'register' | 'account'}) {
  const [back,setBack] = useState('/account')
  const {locale}=useLocale(),tr=(text:string)=>authText(text,locale)
  const account = mode === 'account'
  const register = mode === 'register'
  const [user,setUser] = useState<{email:string, name:string}>()
  const [busy,setBusy] = useState(false)
  const [notice,setNotice] = useState(account ? 'Checking session…' : '')

  const [googleEnabled,setGoogleEnabled] = useState(false)
  const [showPassword,setShowPassword] = useState(false)
  const [capsLock,setCapsLock] = useState(false)
  const [fieldErrors,setFieldErrors] = useState<Record<string,string>>({})
  const invalidField=(name:string,message:string)=>setFieldErrors(old=>({...old,[name]:message}))
  const clearField=(name:string)=>setFieldErrors(old=>{if(!old[name])return old;const next={...old};delete next[name];return next})
  const [guestSaved,setGuestSaved] = useState(0)

  useEffect(() => {
    if (account) return
    setBack(customerReturn(location.search))
    setGuestSaved(readGuestWishlist().length)
    const result = new URLSearchParams(location.search).get('google')
    if (result) setNotice(result === 'collision'
      ? 'This email already has an account. Use your original sign-in method. Linking is unavailable.'
      : 'Google sign-in failed or expired. Please try again.')
    fetch('/api/auth/google/status',{cache:'no-store'})
      .then(response => response.ok?response.json():null)
      .then(data => setGoogleEnabled(data?.enabled === true && ['http://127.0.0.1:3100','https://roam-india.onrender.com'].includes(location.origin)))
      .catch(() => setGoogleEnabled(false))
  },[account])

  async function startGoogle() {
    setBusy(true)
    try {
      const response = await fetch('/api/auth/google/start',{
        method:'POST',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},body:JSON.stringify({returnTo:back}),
      })
      if (!response.ok) { setNotice(messages[response.status] || unavailable); return }
      const target = new URL((await response.json()).url)
      if (target.origin !== 'https://accounts.google.com') throw new Error()
      location.assign(target.href)
    } catch { setNotice(unavailable) }
    finally { setBusy(false) }
  }

  useEffect(() => {
    if (!account) return
    const controller = new AbortController()
    async function load() {
      try {
        const response = await readCustomerSession()
        if (controller.signal.aborted) return
        if (response.status === 401) { location.replace('/login'); return }
        if (response.status===403) {
          const check = await fetch('/api/auth/workspace',{cache:'no-store',signal:controller.signal})
          if (check.ok) { location.replace('/workspace'); return }
        }
        if (!response.ok) { setNotice(messages[response.status] || unavailable); return }
        setUser(await response.json())
        setNotice('')
      } catch { if (!controller.signal.aborted) setNotice(unavailable) }
    }
    void load()
    return () => controller.abort()
  },[account])

  async function submit(action:string, data:object) {
    if (busy) return
    setBusy(true)
    setNotice('Working…')
    try {
      const response = await fetch('/api/auth/' + action,{
        method:'POST', headers:{'Content-Type':'application/json','X-Travel-Request':'1'},
        body:JSON.stringify(data),
      })
      if (account && response.status === 401) { location.replace('/login'); return }
      if (!response.ok) { setNotice(messages[response.status] || unavailable); return }
      if (action === 'profile') setNotice('Profile saved.')
      else {
        if(action==='login'||action==='register')await syncGuestWishlist()
        location.replace(action === 'logout' ? '/login' : customerReturn(location.search))
      }
    } catch { setNotice(unavailable) }
    finally { setBusy(false) }
  }

  return <>
    <Header/>
    <main lang={locale} id="main-content" tabIndex={-1} className={account?'ri-shell ri-account py-10 max-w-4xl':'ri-shell ri-auth-layout py-10'}>{!account&&<aside className="ri-auth-art"><div className="ri-auth-image"/><div><p className="ri-eyebrow">{tr("Your journeys, all together")}</p><h2>{tr("Every great escape begins somewhere.")}</h2><p>{tr("Save the places you love, build your itinerary and keep your travel plans in one place.")}</p></div></aside>}<section className="ri-panel ri-auth-form">
      <p className="ri-eyebrow">{tr("Your Roam India account")} · {tr("Test credentials only")}</p>
      <h1 className="my-4 text-4xl font-bold tracking-tight">{tr(account ? 'Your account' : register ? 'Create account' : 'Sign in')}</h1>
      {!account&&<p className="text-sm text-muted mb-5">{tr(back.startsWith('/customize')?'Sign in to return to your trip draft and save it securely.':back.startsWith('/packages/')?'Sign in to return to your selected journey.':back.startsWith('/support')?'Sign in to save and view private demo support requests.':back==='/account'?'Save your journeys and continue planning.':'Sign in to continue where you left off.')}</p>}
      {!account&&guestSaved>0&&<p className="text-sm text-muted mb-4">{locale==='te'?'సైన్ ఇన్ చేసిన తర్వాత బ్రౌజర్‌లో సేవ్ చేసిన '+guestSaved+' ప్రయాణాలు మీ ఖాతాలో చేరతాయి.':guestSaved+' browser-saved '+(guestSaved===1?'journey':'journeys')+' will be added to your account after signing in.'} <a className="underline" href="/wishlist">{tr("Review your shortlist")}</a>.</p>}
      {user && <>
        <nav aria-label="Account" className="mb-8 grid gap-4 sm:grid-cols-2">
          {groups.map(([heading,links])=><section key={heading} className="rounded-xl border border-ink/10 bg-canvas p-4">
            <h2 className="mb-2 font-bold text-lg">{heading}</h2>
            <ul className="flex flex-col gap-1">
              {links.map(([href,label])=><li key={href}><a href={href} className="inline-flex min-h-11 items-center py-2 text-brand font-semibold hover:underline">{label}</a></li>)}
            </ul>
          </section>)}
        </nav>
        <h2 id="profile" tabIndex={-1} className="mb-2 text-xl font-semibold">{tr("Your profile")}</h2>
        <p className="mb-4 wrap-anywhere">{user.email}</p>
      </>}
      {(!account || user) && <form method="post" className="grid gap-5 font-medium" onSubmit={event => {
        event.preventDefault()
        void submit(account ? 'profile' : mode, Object.fromEntries(new FormData(event.currentTarget)))
      }}>
        {mode !== 'login' && <label>{tr("Display name")}
          <input className={field} name="name" required autoComplete="name" maxLength={80} defaultValue={user?.name} aria-invalid={!!fieldErrors.name} aria-describedby={fieldErrors.name?'name-error':undefined} onInvalid={()=>invalidField('name','Enter your display name.')} onChange={()=>clearField('name')}/>{fieldErrors.name&&<span id="name-error" role="alert" className="block text-sm text-red-800">{tr(fieldErrors.name)}</span>}
        </label>}
        {!account && <>
          <label>{tr("Email")}<input className={field} type="email" name="email" autoComplete="username" required maxLength={254} aria-invalid={!!fieldErrors.email} aria-describedby={fieldErrors.email?'email-error':undefined} onInvalid={()=>invalidField('email','Enter a valid email address.')} onChange={()=>clearField('email')}/>{fieldErrors.email&&<span id="email-error" role="alert" className="block text-sm text-red-800">{tr(fieldErrors.email)}</span>}</label>
          <div><label htmlFor="account-password">{tr("Password")}</label>
            <div className="relative mt-1"><input className={field+' pr-20'} id="account-password" name="password" type={showPassword?'text':'password'} required minLength={8} maxLength={128} aria-invalid={!!fieldErrors.password} aria-describedby={[register?'password-hint':'',capsLock?'caps-lock-hint':'',fieldErrors.password?'password-error':''].filter(Boolean).join(' ')||undefined} onInvalid={()=>invalidField('password','Use 8 to 128 characters. Longer passwords are stronger.')} onChange={()=>clearField('password')} onKeyDown={event=>setCapsLock(event.getModifierState('CapsLock'))} onKeyUp={event=>setCapsLock(event.getModifierState('CapsLock'))} onBlur={()=>setCapsLock(false)} autoComplete={register ? 'new-password' : 'current-password'}/>
            <button type="button" className="absolute right-2 top-1/2 -translate-y-1/2 px-2 py-2 text-sm font-semibold text-brand" aria-pressed={showPassword} onClick={()=>setShowPassword(v=>!v)}>{tr(showPassword?'Hide':'Show')}</button></div>
            {register&&<p id="password-hint" className="mt-1 text-sm font-normal text-muted">{tr("Use 8 to 128 characters. Longer passwords are stronger.")}</p>}{capsLock&&<p id="caps-lock-hint" role="status" className="mt-1 text-sm font-semibold text-amber-800">{tr("Caps Lock is on.")}</p>}{fieldErrors.password&&<p id="password-error" role="alert" className="mt-1 text-sm text-red-800">{tr(fieldErrors.password)}</p>}
          </div>
        </>}
        <button disabled={busy} className="ri-btn ri-btn-primary disabled:opacity-60">
          {tr(account ? 'Save profile' : register ? 'Create account' : 'Sign in')}
        </button>
      </form>}
      {!account && googleEnabled && <>
        <button type="button" disabled={busy} onClick={startGoogle}
          className="ri-btn ri-btn-outline mt-4 w-full disabled:cursor-not-allowed disabled:opacity-60">
          {tr("Continue with Google")}
        </button>
      </>}
      {mode==='login' && <details className="mt-5">
        <summary className="cursor-pointer underline">{tr("Forgot password?")}</summary>
        <p className="mt-2 text-sm">{tr("Password recovery is not available yet. If you know your current password, sign in and open Account Security to change it.")}</p>
      </details>}
      <p role="status" className="my-4">{tr(notice)}</p>
      {account ? <button className="cursor-pointer underline" disabled={busy} onClick={() => submit('logout',{})}>{tr("Sign out")}</button>
        : <a className="underline" href={(register ? '/login' : '/register')+(back==='/account'?'':'?returnTo='+encodeURIComponent(back))}>{tr(register ? 'Sign in instead' : 'Create an account')}</a>}
      <a className="ml-5 underline" href={account?'/':back==='/account'?'/packages':back}>{tr(account?'Home':'Continue exploring')}</a>
    </section></main>
  </>
}
