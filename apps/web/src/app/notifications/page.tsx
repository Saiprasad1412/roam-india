'use client'
import { Header } from '@/components/Header'

import { useEffect, useState } from 'react'
import type { Inbox, Notice } from '../../../../../contracts/inbox'

const labels:Record<Notice['kind'],string> = {
  booking_created:'Demo booking created',
  booking_cancelled:'Demo booking cancelled',
  hold_created:'Temporary demo hold created',
  hold_released:'Demo seats released',
  test_captured:'Test payment capture recorded',
  test_review:'Test capture flagged for review',
  review_requested:'Simulated cancellation review requested',
  exception_seen:'Test capture exception acknowledged',
  cancel_accepted:'Simulated cancellation accepted',
  cancel_declined:'Simulated cancellation request declined',
}
const endpoint='/api/auth/notifications'
const link='text-brand underline disabled:opacity-50'

export default function Notifications() {
  const [page,setPage]=useState<Inbox>()
  const [history,setHistory]=useState<string[]>([])
  const [busy,setBusy]=useState(true)
  const [error,setError]=useState('')
  const [version,refresh]=useState(0)
  useEffect(()=>{
    const controller=new AbortController()
    const {signal}=controller
    setBusy(true)
    setError('')
    const after=history.at(-1)
    fetch(endpoint+(after?'?after='+after:''),{signal,cache:'no-store'}).then(async r=>{
      if (r.status===401) {location.replace('/login?returnTo=/notifications');return}
      if (!r.ok) throw Error()
      const data=await r.json()
      if (!signal.aborted) setPage(data)
    }).catch(()=>{if (!signal.aborted) setError('Could not load notifications. Refresh to try again.')})
      .finally(()=>{if (!signal.aborted) setBusy(false)})
    return ()=>controller.abort()
  },[history,version])

  async function mark(id:string) {
    setBusy(true)
    setError('')
    try {
      const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},
        body:JSON.stringify({action:'read',id})})
      if (!response.ok) throw Error()
      refresh(v=>v+1)
    } catch {
      setBusy(false)
      setError('Could not confirm read status. Refresh and try again.')
    }
  }
  return <><Header/><main id="main-content" tabIndex={-1} className="ri-workflow mx-auto max-w-3xl px-5 py-10">
    <a href="/account" className={link}>Account</a>
    <h1 className="my-4 text-3xl font-semibold">Notifications</h1>
    <p>Local simulations only. No real reservation, charge or refund. No messages leave this app.</p>
    <div className="my-5 flex gap-5">
      <p role="status">{busy?'Updating…':page && !error?page.unread+' unread':''}</p>
      <button className={link} disabled={busy} onClick={()=>setHistory([])}>Refresh latest</button>
    </div>
    {error && <p role="alert">{error}</p>}
    {page && !error && <>
      {!page.items.length && <p>No notifications yet.</p>}
      <ol className="divide-y divide-ink/15">
        {page.items.map(item=><li key={item.id} className="py-4">
          <h2 className="font-semibold">{!item.read_at && 'Unread · '}{labels[item.kind]}</h2>
          <p className="my-2 text-sm text-muted">{item.imported?'Historical record':'Recorded '+new Date(item.recorded_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST'}</p>
          <a className={link} href={item.booking?'/bookings?id='+item.booking:'/holds'}>{item.booking?'View demo booking':'View holds'}</a>
          {!item.read_at && <button className={link+' ml-5'} disabled={busy} onClick={()=>mark(item.id)}>Mark as read<span className="sr-only"> · {labels[item.kind]}</span></button>}
        </li>)}
      </ol>
      <nav className="flex gap-5" aria-label="Notification pages">
        {!!history.length && <button disabled={busy} className={link} onClick={()=>setHistory(history.slice(0,-1))}>Newer</button>}
        {page.more && <button disabled={busy} className={link} onClick={()=>setHistory([...history,page.items[page.items.length-1].id])}>Older</button>}
      </nav>
    </>}
  </main></>
}
