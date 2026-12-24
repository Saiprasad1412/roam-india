'use client'

import { useEffect, useState } from 'react'
import { Header } from '@/components/Header'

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
  const account = mode === 'account'
  const register = mode === 'register'
  const [user,setUser] = useState<{email:string, name:string}>()
  const [busy,setBusy] = useState(false)
  const [notice,setNotice] = useState(account ? 'Checking session…' : '')

  const [googleEnabled,setGoogleEnabled] = useState<boolean>()

  useEffect(() => {
    if (account) return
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
        const response = await fetch('/api/auth/me',{cache:'no-store',signal:controller.signal})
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
        const target = new URLSearchParams(location.search).get('returnTo') || ''
        const safe = /^\/(account\/security|reviews|payments(\?booking=[a-f0-9-]{36})?|notifications|holds|become-partner|support(\?(id|booking)=[a-f0-9-]{36})?|bookings(\?id=[a-f0-9-]{36})?|checkout\?draft=[a-f0-9-]{36}|trips|customize(\?(package|id)=[a-z0-9-]{1,80})?|wishlist|packages(\/[a-z0-9-]{1,80})?)$/.test(target)
        location.replace(action === 'logout' ? '/login' : safe ? target : '/account')
      }
    } catch { setNotice(unavailable) }
    finally { setBusy(false) }
  }

  return <>
    <Header/>
    <main className="mx-auto max-w-md px-5 py-10">
      <p className="text-sm text-muted">Local customer account · Use test credentials only</p>
      <h1 className="my-5 text-3xl font-semibold">{account ? 'Your account' : register ? 'Create account' : 'Sign in'}</h1>
      {user && <>
        <nav aria-label="Account" className="mb-8 flex flex-wrap gap-5 border-y border-ink/15 py-5 font-semibold text-brand underline">
          <a href="#profile">Profile</a>
          <a href="/become-partner">Partner application · Demo</a>
          <a href="/support">Support requests</a>
          <a href="/account/security">Account security</a>
          <a href="/reviews">Private demo reviews</a>
          <a href="/notifications">Notifications</a>
          <a href="/holds">Demo holds</a>
          <a href="/bookings">Demo bookings</a>
          <a href="/payments">Test payment history</a>
          <a href="/emi">Trip savings planner</a>
          <a href="/trips">My trips</a>
          <a href="/customize">Customize trip</a>
          <a href="/wishlist">My wishlist</a>
          <a href="/packages">Browse packages</a>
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
        <button disabled={busy} className="cursor-pointer rounded-lg bg-brand p-3 text-white disabled:opacity-60">
          {account ? 'Save profile' : register ? 'Create account' : 'Sign in'}
        </button>
      </form>}
      {!account && <>
        <button type="button" disabled={!googleEnabled || busy} onClick={startGoogle}
          className="mt-4 w-full cursor-pointer rounded-lg border border-brand p-3 font-medium disabled:cursor-default disabled:opacity-60">
          Continue with Google
        </button>
        {googleEnabled === false && <p className="mt-2 text-sm text-muted">Google sign-in is not configured or unavailable on this site.</p>}
      </>}
      <p role="status" className="my-4">{notice}</p>
      {account ? <button className="cursor-pointer underline" disabled={busy} onClick={() => submit('logout',{})}>Sign out</button>
        : <a className="underline" href={register ? '/login' : '/register'}>{register ? 'Sign in instead' : 'Create an account'}</a>}
      <a className="ml-5 underline" href="/">Home</a>
    </main>
  </>
}
