'use client'
import {useLocale} from '@/lib/locale'
import {recordsText} from '@/features/recordsLocale'

import { useEffect, useState } from 'react'

interface Review {
  reference:string
  state:'captured'|'review'
  paise:number
  requested:string|null
  acknowledged:string|null
  decision:'decline'|'cancel'|null
  allocated:boolean
  cancelled:boolean
}
const button = 'my-2 mr-4 text-brand font-semibold underline disabled:opacity-50'

export function TestReviews({booking,exception}:{booking?:string,exception?:boolean}) {
 const {locale}=useLocale();const tx=(value:string)=>recordsText(value,booking?locale:'en')
  const endpoint = booking?'/api/auth/test-review':'/api/auth/workspace/finance/test-reviews'
  const [rows,setRows] = useState<Review[]>([])
  const [busy,setBusy] = useState(true)
  const [error,setError] = useState('')
  const [notice,setNotice] = useState('')
  const [version,reload] = useState(0)
  useEffect(()=>{
    const controller = new AbortController()
    const {signal} = controller
    setBusy(true)
    fetch(endpoint+(booking?'?booking='+booking:''),{cache:'no-store',signal})
      .then(async r=>{
        if (!r.ok) throw Error()
        const items = await r.json()
        if (!signal.aborted) {setRows(items);setError('')}
      }).catch(()=>{if (!signal.aborted) setError('Could not load test review status.')})
      .finally(()=>{if (!signal.aborted) setBusy(false)})
    return ()=>controller.abort()
  },[endpoint,booking,version])

  async function act(action:string,reference?:string) {
    if (action==='cancel' && !window.confirm('Simulate cancellation and release any TEST allocation? No money will move.')) return
    if (action==='decline' && !window.confirm('Decline this request permanently and retain any allocation?')) return
    setBusy(true)
    setNotice('')
    try {
      const res = await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},
        body:JSON.stringify(booking?{booking,action}:{reference,action})})
      if (!res.ok) throw Error()
      setNotice(booking?'Local request recorded.':'Local review recorded.')
      reload(n=>n+1)
    } catch {
      setError('Could not confirm the change. Refresh before retrying.')
      setBusy(false)
    }
  }

  return <section lang={booking?locale:"en"} className="my-4 border-y border-ink/15 py-3">
    <p>{tx("Local simulation only. No refund, money movement or supplier contact.")}</p>
    <button disabled={busy} className={button} onClick={()=>{setNotice('');reload(n=>n+1)}}>{tx("Refresh review")}</button>
    <p role="status">{tx(busy?'Checking reviews…':notice)}</p>
    {error && <p role="alert">{tx(error)}</p>}
    {!error && !busy && !rows.length && <p>{tx("No pending test reviews.")}</p>}
    {!error && rows.map(item=>booking ? <div key={booking}>
      {exception && <p>{tx("Test capture exception")} · {tx(item.acknowledged?'Acknowledged':'Awaiting finance review')}</p>}
      {item.cancelled && <p>{tx("Demo booking cancelled.")}</p>}
      {item.decision ? <p>{tx(item.decision==='cancel'?'Simulated cancellation accepted.':'Request declined. No allocation changes.')}</p>
        :item.requested ? <p>{tx("Cancellation and refund review requested. Any allocated seats remain held.")}</p>
        :<button className={button} disabled={busy} onClick={()=>act('request')}>{tx("Request simulated cancellation and refund review")}</button>}
    </div> : <article key={item.reference} className="my-4 border-t border-ink/15 pt-4">
      <h2 className="font-semibold wrap-anywhere">Test intent {item.reference}</h2>
      <p>Illustrative INR {(item.paise/100).toLocaleString('en-IN')} · {item.allocated?'TEST seats allocated':'No allocation'} · {item.cancelled?'Demo cancelled':'Demo active'}</p>
      {item.state==='review' && !item.acknowledged && <p>Capture exception
        <button className={button+' ml-3'} disabled={busy} onClick={()=>act('acknowledge',item.reference)}>Acknowledge only</button></p>}
      {item.requested && !item.decision && <>
        <p>Cancellation request · {new Date(item.requested).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})} IST</p>
        <button className={button} disabled={busy} onClick={()=>act('cancel',item.reference)}>Simulate cancellation and release allocation</button>
        <button className={button} disabled={busy} onClick={()=>act('decline',item.reference)}>Decline request</button>
      </>}
    </article>)}
  </section>
}
