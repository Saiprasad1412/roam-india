'use client'
import {StaffText,StaffLocaleControl} from '@/features/StaffText'

import { useState } from 'react'

export function WorkspaceActions({login=false}:{login?:boolean}) {
  const [busy,setBusy] = useState(false)
  const [message,setMessage] = useState('')
  const input = 'mt-1 block w-full rounded-lg border border-ink/30 bg-white p-3'
  return <form method="post" className="grid gap-4" onSubmit={async event=>{
    event.preventDefault()
    if (busy) return
    const data = Object.fromEntries(new FormData(event.currentTarget))
    setBusy(true)
    setMessage('')
    try {
      const response = await fetch(login?'/api/auth/workspace/login':'/api/auth/logout',{
        method:'POST',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},
        body:JSON.stringify(data),redirect:'error',
      })
      if (response.status===204 || (!login && response.status===401)) {
        location.replace(login?'/workspace':'/workspace/login')
        return
      }
      setMessage(response.status===429 ? 'Too many attempts. Try again in a minute.' :
        login && [400,401,403].includes(response.status) ? 'Check your credentials and workspace access.' :
        'Request failed. Please retry.')
    } catch { setMessage('Local service unavailable. Please retry.') }
    finally { setBusy(false) }
  }}>
    {login && <>
      <label><StaffText text={"Workspace email"}/><input name="email" type="email" autoComplete="username" required maxLength={254} className={input}/></label>
      <label><StaffText text="Password"/><input name="password" type="password" autoComplete="current-password" required minLength={12} maxLength={128} className={input}/></label>
    </>}
    <button disabled={busy} className="cursor-pointer rounded-lg bg-brand px-5 py-3 font-semibold text-white disabled:opacity-60">
      <StaffText text={login?'Sign in':'Sign out'}/>
    </button>
    <p role="status">{busy?'Working…':message}</p>
  </form>
}
