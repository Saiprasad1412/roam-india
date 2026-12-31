'use client'

import { useEffect, useState } from 'react'
import { customerReturn, groups } from '@/lib/customerNavigation'
import { Header } from '@/components/Header'
import {readCustomerSession} from '@/lib/customerSessionRead'

const messages: Record<number,string> = {
  400: 'Check your name, email and password length.',
  401: 'Email or password is incorrect.',
  403: 'Access denied. Check the local site address or account permissions.',
  409: 'Registration unavailable for this address. Try signing in.',
  429: 'Too many attempts. Wait a minute and try again.',
}
const unavailable = 'Account service unavailable. Check the local API and database, then reload.'
const field = 'mt-1 block w-full rounded-lg border border-ink/30 bg-white p-3 font-normal'

export function AccountForm({mode}: {mode: 'login' | 'register' | 'account'}) {
  const [back,setBack] = useState('/account')
  const account = mode === 'account'
  const register = mode === 'register'
  const [user,setUser] = useState<{email:string, name:string}>()
  const [busy,setBusy] = useState(false)
  const [notice,setNotice] = useState(account ? 'Checking session…' : '')

  const [googleEnabled,setGoogleEnabled] = useState<boolean>()

  useEffect(() => {
    if (account) return
    setBack(customerReturn(location.search))
    const result = new URLSearchParams(location.search).get('google')
    if (result) setNotice(result === 'collision'
      ? 'This email already has an account. Use your original sign-in method. Linking is unavailable.'
      : 'Google sign-in failed or expired. Please try again.')
    fetch('/api/auth/google/status',{cache:'no-store'})
      .then(response => response.json())
      .then(data => setGoogleEnabled(data.enabled === true && location.origin === 'http://127.0.0.1:3100'))
      .catch(() => setGoogleEnabled(false))
  },[account])

  async function startGoogle() {
    setBusy(true)
    try {
      const response = await fetch('/api/auth/google/start',{
        method:'POST',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},body:'{}',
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
        location.replace(action === 'logout' ? '/login' : customerReturn(location.search))
      }
    } catch { setNotice(unavailable) }
    finally { setBusy(false) }
  }

  return <>
    <Header/>
    <main id="main-content" tabIndex={-1} className={account?'ri-shell ri-account py-10 max-w-4xl':'ri-shell ri-auth-layout py-10'}>{!account&&<aside className="ri-auth-art"><div className="ri-auth-image"/><div><p className="ri-eyebrow">Your journeys, all together</p><h2>Every great escape begins somewhere.</h2><p>Save the places you love, build your itinerary and keep your travel plans in one place.</p></div></aside>}<section className="ri-panel ri-auth-form">
      <p className="ri-eyebrow">Your Roam India account · Test credentials only</p>
      <h1 className="my-4 text-4xl font-bold tracking-tight">{account ? 'Your account' : register ? 'Create account' : 'Sign in'}</h1>
      {user && <>
        <nav aria-label="Account" className="mb-8 grid gap-4 sm:grid-cols-2">
          {groups.map(([heading,links])=><section key={heading} className="rounded-xl border border-ink/10 bg-canvas p-4">
            <h2 className="mb-2 font-bold text-lg">{heading}</h2>
            <ul className="flex flex-col gap-1">
              {links.map(([href,label])=><li key={href}><a href={href} className="inline-flex min-h-11 items-center py-2 text-brand font-semibold hover:underline">{label}</a></li>)}
            </ul>
          </section>)}
        </nav>
        <h2 id="profile" tabIndex={-1} className="mb-2 text-xl font-semibold">Your profile</h2>
        <p className="mb-4 wrap-anywhere">{user.email}</p>
      </>}
      {(!account || user) && <form method="post" className="grid gap-5 font-medium" onSubmit={event => {
        event.preventDefault()
        void submit(account ? 'profile' : mode, Object.fromEntries(new FormData(event.currentTarget)))
      }}>
        {mode !== 'login' && <label>Display name
          <input className={field} name="name" required autoComplete="name" maxLength={80} defaultValue={user?.name}/>
        </label>}
        {!account && <>
          <label>Email<input className={field} type="email" name="email" autoComplete="username" required maxLength={254}/></label>
          <label>Password (12–128 characters)
            <input className={field} name="password" type="password" required minLength={12} maxLength={128}
              autoComplete={register ? 'new-password' : 'current-password'}/>
          </label>
        </>}
        <button disabled={busy} className="ri-btn ri-btn-primary disabled:opacity-60">
          {account ? 'Save profile' : register ? 'Create account' : 'Sign in'}
        </button>
      </form>}
      {!account && <>
        <button type="button" disabled={!googleEnabled || busy} onClick={startGoogle}
          className="ri-btn ri-btn-outline mt-4 w-full disabled:cursor-not-allowed disabled:opacity-60">
          Continue with Google
        </button>
        {googleEnabled === false && <p className="mt-2 text-sm text-muted">Google sign-in is not configured or unavailable on this site.</p>}
      </>}
      {mode==='login' && <details className="mt-5">
        <summary className="cursor-pointer underline">Forgot password?</summary>
        <p className="mt-2 text-sm">Password reset is disabled in this demo. No recovery email or code can be sent. If you know your current password, sign in and open Account → Security to change it.</p>
      </details>}
      <p role="status" className="my-4">{notice}</p>
      {account ? <button className="cursor-pointer underline" disabled={busy} onClick={() => submit('logout',{})}>Sign out</button>
        : <a className="underline" href={(register ? '/login' : '/register')+(back==='/account'?'':'?returnTo='+encodeURIComponent(back))}>{register ? 'Sign in instead' : 'Create an account'}</a>}
      <a className="ml-5 underline" href="/">Home</a>
    </section></main>
  </>
}
