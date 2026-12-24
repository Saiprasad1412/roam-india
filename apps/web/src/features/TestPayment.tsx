'use client'

import { useEffect, useState } from 'react'

type Checkout = new (options:Record<string,unknown>)=>{open():void}
const sdk = ()=> (window as Window & {Razorpay?:Checkout}).Razorpay

export function TestPayment({booking}:{booking:string}) {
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
  return <section className="my-5 border-y border-ink/15 py-4">
    <h2 className="font-semibold">Razorpay test mode {enabled?'':'· Disabled'}</h2>
    <p>No real charge or supplier reservation. Use test data only.</p>
    {enabled && <button disabled={busy} className="my-2 text-brand underline" onClick={()=>run()}>Open test checkout</button>}
    <p role="status">{message}</p>
  </section>
}
