'use client'

import { useEffect, useState } from 'react'
import { Header } from '@/components/Header'
import type { Ticket } from '../../../../../contracts/support'

const endpoint = '/api/auth/support'
const field = 'mt-1 block w-full rounded-lg border border-ink/25 bg-white p-3'
const button = 'cursor-pointer rounded-lg bg-brand px-5 py-3 font-semibold text-white disabled:opacity-60'
const date = (value:string) => new Date(value).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST'
const login = () => location.replace('/login?returnTo='+encodeURIComponent(location.pathname+location.search))

function Message() {
  return <label>Message (up to 800 characters)
    <textarea className={field} name="message" rows={4} required maxLength={800} aria-describedby="privacy"/>
    <span id="privacy" className="text-sm text-muted">Use fictional details only. Leave out personal IDs, passwords and financial information.</span>
  </label>
}

export default function Support() {
  const [tickets,setTickets] = useState<Ticket[]>()
  const [detail,setDetail] = useState(false)
  const [booking,setBooking] = useState<string>()
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  const [retry,setRetry] = useState(0)
  const [notice,setNotice] = useState('')
  const ticket = detail ? tickets?.[0] : undefined

  useEffect(()=>{
    const controller = new AbortController()
    const {signal} = controller
    async function load() {
      setError('')
      const params = new URLSearchParams(location.search)
      const id = params.get('id')
      const reference = params.get('booking')
      setDetail(!!id)
      try {
        const response = await fetch(endpoint+(id?'?id='+encodeURIComponent(id):''),{signal,cache:'no-store'})
        if (response.status===401) return login()
        if (!response.ok) throw new Error()
        if (reference && !id) {
          const check = await fetch('/api/auth/bookings?id='+encodeURIComponent(reference),{signal,cache:'no-store'})
          if (!check.ok) throw new Error()
          setBooking(reference)
        }
        const data = await response.json()
        if (!signal.aborted) setTickets(data)
      } catch { if (!signal.aborted) setError('Support or the requested record is unavailable.') }
    }
    void load()
    return ()=>controller.abort()
  },[retry])

  async function save(action:string,form?:HTMLFormElement) {
    if (busy) return
    const values = form ? Object.fromEntries(new FormData(form)) : {}
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const response = await fetch(endpoint,{
        method:'POST',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},
        body:JSON.stringify({...values,action,id:ticket?.id,booking}),
      })
      if (response.status===401) return login()
      if (!response.ok) {
        setError(response.status===400 ? 'Check the lengths and remove sensitive details or unsupported characters.'
          : response.status===409 ? 'This request is closed. Reload to see its current status.'
          : 'Could not update the request. Check your requests before retrying.')
        return
      }
      const data:Ticket[] = await response.json()
      if (action==='create') { location.replace('/support?id='+data[0].id); return }
      setTickets(data)
      form?.reset()
      setNotice(action==='follow'?'Follow-up saved.':'Request '+data[0].status+'.')
    } catch { setError('Could not confirm the change. Check your requests before retrying.') }
    finally { setBusy(false) }
  }

  return <>
    <Header/>
    <main id="main-content" tabIndex={-1} className="ri-workflow mx-auto max-w-3xl px-5 py-10">
      <nav className="flex flex-wrap gap-5 text-brand underline">
        <a href="/account">Account</a><a href="/support">All requests</a><a href="/bookings">Demo bookings</a>
      </nav>
      <h1 className="mt-7 text-3xl font-semibold">Support requests</h1>
      <p className="my-4 font-semibold">Demo support, no agent is contacted. Use fictional text only, without numbers, links, names or private details. Claimed cases can receive simulated responses.</p>
      <p role="status">{busy?'Saving…':notice || (!tickets && !error?'Loading requests…':'')}</p>
      {error && <p role="alert" className="my-4">{error} <button className="underline"
        onClick={()=>tickets ? location.reload() : setRetry(retry+1)}>Reload</button></p>}
      {ticket && <section className="space-y-4">
        <h2 className="text-xl font-semibold wrap-anywhere">{ticket.subject}</h2>
        <p>{ticket.category} · {ticket.status} · Created {date(ticket.created_at)}</p>
        <p className="text-sm wrap-anywhere">Request ID: {ticket.id}</p>
        {ticket.booking_id && <a className="block text-brand underline" href={'/bookings?id='+ticket.booking_id}>View linked demo booking</a>}
        <ol aria-label="Demo conversation" className="divide-y divide-ink/15">
          {ticket.messages?.map(item=><li key={item.id} className="py-4">
            <p className="text-sm text-muted">{item.simulated?'Simulated support response':'You'} · {date(item.created_at)}</p>
            <p className="mt-2 whitespace-pre-wrap wrap-anywhere">{item.message}</p>
          </li>)}
        </ol>
        {ticket.status==='open' && <form method="post" className="grid gap-3" onSubmit={event=>{
          event.preventDefault()
          void save('follow',event.currentTarget)
        }}>
          <Message/>
          <button className={button} disabled={busy}>Add follow-up</button>
        </form>}
        <button className="cursor-pointer py-3 font-semibold text-brand underline" disabled={busy}
          onClick={()=>save(ticket.status==='open'?'close':'reopen')}>
          {ticket.status==='open'?'Close request':'Reopen request'}
        </button>
      </section>}
      {tickets && !detail && <>
        <form method="post" className="grid gap-4" onSubmit={event=>{
          event.preventDefault()
          void save('create',event.currentTarget)
        }}>
          <h2 className="text-xl font-semibold">New request</h2>
          {booking && <p className="wrap-anywhere">Demo booking: {booking} <a href="/support" className="underline">Remove reference</a></p>}
          <label>Category<select className={field} name="category" defaultValue={booking?'Demo booking':''} required>
            <option value="">Choose category</option>
            {['Account','Trip planning','Demo booking','Other'].map(value=><option key={value}>{value}</option>)}
          </select></label>
          <label>Subject (up to 100 characters)<input className={field} name="subject" required maxLength={100}/></label>
          <Message/>
          <button className={button} disabled={busy}>Save local request</button>
        </form>
        <h2 className="mt-10 mb-4 text-xl font-semibold">Your requests</h2>
        {!tickets.length && <p>No requests yet.</p>}
        <ul className="divide-y divide-ink/15">
          {tickets.map(item=><li key={item.id} className="py-4">
            <a className="font-semibold text-brand underline wrap-anywhere" href={'/support?id='+item.id}>{item.subject}</a>
            <p>{item.category} · {item.status} · Updated {date(item.updated_at)}</p>
          </li>)}
        </ul>
      </>}
    </main>
  </>
}
