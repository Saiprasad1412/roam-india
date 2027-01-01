'use client'
import {useLocale} from '@/lib/locale'
import {recordsText} from '@/features/recordsLocale'

import { useEffect, useState } from 'react'
import { Header } from '@/components/Header'
import { customerReturn } from '@/lib/customerNavigation'
import type { Ticket } from '../../../../../contracts/support'

const endpoint = '/api/auth/support'
const field = 'mt-1 block w-full rounded-lg border border-ink/25 bg-white p-3'
const button = 'cursor-pointer rounded-lg bg-brand px-5 py-3 font-semibold text-white disabled:opacity-60'
const date = (value:string) => new Date(value).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST'
const login = () => location.replace('/login?returnTo='+encodeURIComponent(location.pathname+location.search))

function Message() {
 const {locale}=useLocale();const tx=(value:string)=>recordsText(value,locale)
  return <label>{tx("Message (up to 800 characters)")}
    <textarea className={field} name="message" rows={4} required maxLength={800} aria-describedby="privacy"/>
    <span id="privacy" className="text-sm text-muted">{tx("Use fictional details only. Leave out personal IDs, passwords and financial information.")}</span>
  </label>
}

export default function Support() {
 const {locale}=useLocale();const tx=(value:string)=>recordsText(value,locale)
  const [tickets,setTickets] = useState<Ticket[]>()
  const [guest,setGuest] = useState(false)
  const [back,setBack] = useState('/support')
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
      setBack(customerReturn('?returnTo='+encodeURIComponent(location.pathname+location.search)))
      const id = params.get('id')
      const reference = params.get('booking')
      setDetail(!!id)
      try {
        const response = await fetch(endpoint+(id?'?id='+encodeURIComponent(id):''),{signal,cache:'no-store'})
        if(response.status===401){if(!signal.aborted){setGuest(true);setTickets(undefined)}return}
        setGuest(false)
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
    <main lang={locale} id="main-content" tabIndex={-1} className="ri-workflow mx-auto max-w-3xl px-5 py-10">
      <nav className="flex flex-wrap gap-5 text-brand underline">
        <a href="/account">{tx('Account')}</a>{detail&&<a href="/support">{tx('All requests')}</a>}
      </nav>
      <section className="ri-page-lead"><h1>{tx(guest?'How can we help?':'Support requests')}</h1></section>
      <p className="my-4 font-semibold">{tx("Demo support, no agent is contacted. Use fictional text only, without numbers, links, names or private details. Claimed cases can receive simulated responses.")}</p>
      <p role="status">{tx(busy?'Saving…':notice || (!guest && !tickets && !error?'Loading requests…':''))}</p>
      {error && <p role="alert" className="my-4">{tx(error)} <button className="underline"
        onClick={()=>tickets ? location.reload() : setRetry(retry+1)}>{tx("Reload")}</button></p>}
      {guest&&<section className="space-y-5">
        <p>{tx("Explore common trip-planning questions without signing in. To save an inquiry or access private requests, sign in to your account.")}</p>
        <div className="ri-panel space-y-4"><h2 className="text-xl font-semibold">{tx("Planning help")}</h2>
          <details><summary className="cursor-pointer font-semibold">{tx("How do I choose a tour?")}</summary><p className="mt-3">{tx("Use the trip finder for your dates, group and budget, or browse destinations. Each route explains its Essential, Comfort and Luxury inclusions.")} <a href="/planner" className="text-brand underline">{tx("Open trip finder")}</a>.</p></details>
          <details><summary className="cursor-pointer font-semibold">{tx("Can I design my own route?")}</summary><p className="mt-3">{tx("Yes. Select your stops and only the services you want. Review the estimate as a guest, then sign in to save the draft.")} <a href="/customize" className="text-brand underline">{tx("Customize a trip")}</a>.</p></details>
          <details><summary className="cursor-pointer font-semibold">{tx("How do reservations and payments work?")}</summary><p className="mt-3">{tx("This catalogue is a demonstration. The estimates, holds and records do not reserve real travel, charge money or confirm pickup or accommodation.")}</p></details>
          <details><summary className="cursor-pointer font-semibold">{tx("How can I view a saved inquiry?")}</summary><p className="mt-3">{tx("Sign in to your own account to view only your private saved demo requests and booking references.")}</p></details>
        </div>
        <div className="ri-panel"><p className="ri-eyebrow">{tx("Still need help?")}</p><h2 className="text-xl font-semibold mt-2">{tx("Create a private inquiry")}</h2><p className="my-3">{tx("Sign in to save fictional demo text. No message is sent to a real agent.")}</p><a className="ri-btn ri-btn-primary" href={'/login?returnTo='+encodeURIComponent(back)}>{tx("Sign in to create a request")}</a></div>
      </section>}
      {ticket && <section className="space-y-4">
        <h2 className="text-xl font-semibold wrap-anywhere" dir="auto">{ticket.subject}</h2>
        <p>{tx(ticket.category)} · {tx(ticket.status)} · {tx("Created")} {date(ticket.created_at)}</p>
        <p className="text-sm wrap-anywhere">{tx("Request ID:")} <span lang="en">{ticket.id}</span></p>
        {ticket.booking_id && <a className="block text-brand underline" href={'/bookings?id='+ticket.booking_id}>{tx("View linked demo booking")}</a>}
        <ol aria-label={tx("Demo conversation")} className="divide-y divide-ink/15">
          {ticket.messages?.map(item=><li key={item.id} className="py-4">
            <p className="text-sm text-muted">{tx(item.simulated?'Simulated support response':'You')} · {date(item.created_at)}</p>
            <p className="mt-2 whitespace-pre-wrap wrap-anywhere" dir="auto" lang={item.simulated?"en":undefined}>{item.message}</p>
          </li>)}
        </ol>
        {ticket.status==='open' && <form method="post" className="grid gap-3" onSubmit={event=>{
          event.preventDefault()
          void save('follow',event.currentTarget)
        }}>
          <Message/>
          <button className={button} disabled={busy}>{tx("Add follow-up")}</button>
        </form>}
        <button className="cursor-pointer py-3 font-semibold text-brand underline" disabled={busy}
          onClick={()=>save(ticket.status==='open'?'close':'reopen')}>
          {tx(ticket.status==='open'?'Close request':'Reopen request')}
        </button>
      </section>}
      {tickets && !detail && <>
        <details className="ri-panel" open={!!booking||tickets.length===0}><summary className="cursor-pointer font-semibold">{tx('New request')}</summary>
        <form method="post" className="grid gap-4" onSubmit={event=>{
          event.preventDefault()
          void save('create',event.currentTarget)
        }}>

          {booking && <p className="wrap-anywhere">{tx("Demo booking")}: <span lang="en">{booking}</span> <a href="/support" className="underline">{tx("Remove reference")}</a></p>}
          <label>{tx("Category")}<select className={field} name="category" defaultValue={booking?'Demo booking':''} required>
            <option value="">{tx("Choose category")}</option>
            {['Account','Trip planning','Demo booking','Other'].map(value=><option key={value} value={value}>{tx(value)}</option>)}
          </select></label>
          <label>{tx("Subject (up to 100 characters)")}<input className={field} name="subject" required maxLength={100}/></label>
          <Message/>
          <button className={button} disabled={busy}>{tx("Save local request")}</button>
        </form>
        </details><h2 className="mt-8 mb-4 text-xl font-semibold">{tx('Your requests')}</h2>
        {!tickets.length && <p>{tx("No requests yet.")}</p>}
        <ul className="divide-y divide-ink/15">
          {tickets.map(item=><li key={item.id} className="py-4">
            <a className="font-semibold text-brand underline wrap-anywhere" href={'/support?id='+item.id} dir="auto">{item.subject}</a>
            <p>{tx(item.category)} · {tx(item.status)} · {tx("Updated")} {date(item.updated_at)}</p>
          </li>)}
        </ul>
      </>}
    </main>
  </>
}
