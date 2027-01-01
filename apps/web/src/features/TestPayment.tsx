'use client'
import {useLocale} from '@/lib/locale'
import {recordsText} from '@/features/recordsLocale'
import { TestReviews } from './TestReviews'

import { useEffect, useState } from 'react'

type Checkout = new (options:Record<string,unknown>)=>{open():void}
const sdk = ()=> (window as Window & {Razorpay?:Checkout}).Razorpay

interface Binding {
  bound:{expires:string,allocated:boolean,active:boolean}|null
  choices:{id:string,expires:string}[]
  payment:string|null
}
const time = (value:string)=>new Date(value).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST'

export function TestPayment({booking,cancelled}:{booking:string,cancelled:boolean}) {
 const {locale}=useLocale();const tx=(value:string)=>recordsText(value,locale)
  const [data,setData] = useState<Binding>()
  const [revision,refresh] = useState(0)
  const [error,setError] = useState('')
  useEffect(()=>{
    const controller = new AbortController()
    const {signal} = controller
    setData(undefined)
    fetch('/api/auth/holds?booking='+booking,{signal,cache:'no-store'}).then(async r=>{
      if (!r.ok) throw Error()
      const [result] = await r.json()
      if (!signal.aborted) {setData(result);setError('')}
    }).catch(()=>{if (!signal.aborted) setError('Could not check linked seats.')})
    return ()=>controller.abort()
  },[booking,cancelled,revision])
  async function bind(hold:string) {
    setBusy(true)
    setMessage('')
    try {
      const res = await fetch('/api/auth/holds',{method:'POST',
        headers:{'Content-Type':'application/json','X-Travel-Request':'1'},
        body:JSON.stringify({action:'bind',booking,hold})})
      if (!res.ok) throw Error()
      const [result] = await res.json()
      setData(result)
    } catch {
      setMessage('Could not confirm the link. Refresh to check your hold.')
    } finally {setBusy(false)}
  }
  const [enabled,enable] = useState(false)
  const [busy,setBusy] = useState(false)
  const [message,setMessage] = useState('')
  useEffect(()=>{
    fetch('/api/auth/payment-config',{cache:'no-store'}).then(r=>r.json())
      .then(c=>enable(c.enabled===true && c.mode==='test')).catch(()=>enable(false))
  },[])
  async function run(proof?:{payment:string,signature:string}) {
    setBusy(true)
    setMessage('Checking test payment…')
    try {
      const response = await fetch('/api/auth/test-payment',{method:'POST',
        headers:{'Content-Type':'application/json','X-Travel-Request':'1'},
        body:JSON.stringify({booking,action:proof?'verify':'start',...proof})})
      if (!response.ok) throw Error()
      const data = await response.json()
      if (data.state!=='ordered') {
        refresh(n=>n+1)
        setMessage(data.state==='captured'?'Test capture verified. No reservation.':
          data.state==='expired'?'Test window expired.':'Test capture not confirmed. Check the test dashboard before proceeding.')
        setBusy(false)
        return
      }
      if (proof || !data.key?.startsWith('rzp_test_')) throw Error()
      if (!sdk()) await new Promise<void>((resolve,reject)=>{
        const script = document.createElement('script')
        script.src='https://checkout.razorpay.com/v1/checkout.js'
        script.onload=()=>resolve()
        script.onerror=reject
        document.head.appendChild(script)
      })
      const Razorpay = sdk()
      if (!Razorpay) throw Error()
      setMessage('')
      new Razorpay({key:data.key,amount:data.amount,currency:'INR',order_id:data.order,
        name:'Local test only',description:'Fictional trip · No reservation',
        modal:{ondismiss:()=>setBusy(false)},
        handler:(r:{razorpay_payment_id:string,razorpay_signature:string})=>
          run({payment:r.razorpay_payment_id,signature:r.razorpay_signature})}).open()
    } catch {
      setBusy(false)
      setMessage('Test payment unavailable or unverified. No reservation.')
    }
  }
  return <section lang={locale} className="my-5 border-y border-ink/15 py-4">
    <h2 className="font-semibold">{tx(enabled?'Simulated payment test':'Payment not required')}</h2>
    <p>{tx("No real charge or supplier reservation. Use only fictional information.")}</p>
    <p>{tx("Test checkout requires your active hold for the same package, departure date and party size. Linking is permanent and does not extend expiry.")}</p>
    <a className="underline" href="/holds">{tx("My demo holds")}</a>
    <button className="ml-4 underline" disabled={busy} onClick={()=>refresh(n=>n+1)}>{tx("Refresh status")}</button>
    {!data && <p role="status">{tx(error || 'Checking holds…')}</p>}
    {(data?.payment==='review' || data?.payment==='captured') && <TestReviews booking={booking} exception={data.payment==='review'}/>}
    {data?.bound?.allocated ? <p>{tx("TEST allocation recorded. Only a simulated finance cancellation can release these seats.")}</p>
      : data?.bound ? <p>{data.bound.active?tx('Linked until')+' '+time(data.bound.expires):tx('Linked hold no longer eligible.')}</p>
      : data && !cancelled && (data.payment ? <p>{tx("Earlier test record without a linked hold. No allocation.")}</p>
        : data.choices.length ? data.choices.map(option=><button key={option.id} disabled={busy}
            className="block py-2 text-brand underline" onClick={()=>bind(option.id)}>
            {tx("Link hold ending")} {time(option.expires)} · {option.id.slice(0,8)}
          </button>) : <p>{tx("No matching hold.")} <a href="/packages" className="underline">{tx("Check demo departures")}</a></p>)}
    {enabled && !cancelled && data?.bound?.active && !data.payment?.match(/^(review|captured|unknown|creating)$/) && <button disabled={busy} className="my-2 text-brand underline" onClick={()=>run()}>{tx("Open test checkout")}</button>}
    <p role="status">{tx(message)}</p>
  </section>
}
