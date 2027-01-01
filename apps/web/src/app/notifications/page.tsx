'use client'
import {useLocale} from '@/lib/locale'
import {recordsText} from '@/features/recordsLocale'
import {deadlineRead} from '@/lib/deadlineRead'
import {Header} from '@/components/Header'
import {useEffect,useState} from 'react'
import type {Inbox} from '../../../../../contracts/inbox'
import {isGroupNotice,isWaitlistNotice,noticeDestination,noticeLabels,nextNoticeCursor} from '@/features/notificationDisplay'

const endpoint='/api/auth/notifications'
const link='inline-flex min-h-11 items-center text-brand underline underline-offset-4 disabled:opacity-50'

export default function Notifications(){
 const {locale}=useLocale();const tx=(value:string)=>recordsText(value,locale)
 const [page,setPage]=useState<Inbox>()
 const [history,setHistory]=useState<string[]>([])
 const [busy,setBusy]=useState(true)
 const [error,setError]=useState('')
 const [version,refresh]=useState(0)
 useEffect(()=>{
  const controller=new AbortController(),{signal}=controller
  setBusy(true);setError('');setPage(undefined)
  const after=history.at(-1)
  deadlineRead(endpoint+(after?'?after='+encodeURIComponent(after):''),{signal,cache:'no-store'},async r=>{
   if(r.status===401){location.replace('/login?returnTo=/notifications');return}
   if(!r.ok)throw Error()
   const data:Inbox=await r.json()
   if(!Array.isArray(data.items)||typeof data.more!=='boolean'||!Number.isInteger(data.unread))throw Error()
   if(!signal.aborted)setPage({...data,items:[...new Map(data.items.map(item=>[item.id,item])).values()]})
  }).catch(()=>{if(!signal.aborted)setError('Could not load notifications. Refresh or retry this page.')})
   .finally(()=>{if(!signal.aborted)setBusy(false)})
  return ()=>controller.abort()
 },[history,version])

 function refreshLatest(){setBusy(true);setPage(undefined);setHistory([]);refresh(v=>v+1)}
 function retry(){setBusy(true);setPage(undefined);refresh(v=>v+1)}
 function go(next:string[]){setBusy(true);setPage(undefined);setHistory(next)}
 async function mark(id:string){
  if(busy)return
  setBusy(true);setError('')
  try{
   const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},
    body:JSON.stringify({action:'read',id})})
   if(response.status===401){location.replace('/login?returnTo=/notifications');return}
   if(!response.ok)throw Error()
   refresh(v=>v+1)
  }catch{setBusy(false);setError('Could not confirm read status. Refresh and try again.')}
 }
 const older=nextNoticeCursor(page,history)
 return <><Header/><main lang={locale} id="main-content" tabIndex={-1} className="ri-workflow mx-auto max-w-3xl px-5 py-10">
  <nav aria-label={tx("Breadcrumb")} className="text-sm text-muted"><a href="/account" className={link}>{tx("Account")}</a> / {tx("Notifications")}</nav>
  <section className="ri-page-lead"><p className="ri-eyebrow">{tx("Your private activity")}</p><h1>{tx("Notifications")}</h1><p>{tx("Follow your demo bookings, seat holds and shared-trip changes.")}</p></section>
  <div className="ri-panel"><p className="text-sm text-muted">{tx("Group and waitlist updates are observed when you open or refresh notifications. No real reservation, charge or refund, email or external message.")}</p></div>
  <div className="my-5 flex flex-wrap items-center justify-between gap-3"><p role="status">{busy?tx('Updating notifications.'):page&&!error?page.unread+' '+tx('unread'):''}</p><button type="button" className="ri-btn ri-btn-outline" disabled={busy} onClick={refreshLatest}>{tx("Refresh latest")}</button></div>
  {error&&<div className="ri-empty"><p role="alert">{tx(error)}</p><button type="button" className="ri-btn ri-btn-outline mt-3" disabled={busy} onClick={retry}>{tx("Retry this page")}</button></div>}
  <section aria-label={tx("Notification list")} aria-busy={busy}>
   {busy&&<p className="ri-loading" aria-hidden="true">{tx("Checking your activity.")}</p>}
   {!busy&&page&&!error&&<>
    {!page.items.length&&<div className="ri-empty"><h2 className="text-xl font-semibold">{tx("No notifications on this page")}</h2><p className="text-muted mt-2">{tx("This is where updates to your demo trips and reservations will appear.")}</p><a className={link} href="/group-departures">{tx("Explore shared trips")}</a></div>}
    <ol className="grid gap-3">{page.items.map(item=>{
     const label=noticeLabels[item.kind]??'Account activity recorded',destination=noticeDestination(item)
     return <li key={item.id} className="ri-panel">
      <div className="flex flex-wrap items-center gap-2"><span className="ri-eyebrow">{tx(isGroupNotice(item)?'Shared trips':'Account activity')}</span>{!item.read_at&&<span className="rounded-full bg-brand px-2 py-1 text-xs font-semibold text-white">{tx("Unread")}</span>}</div>
      <h2 className="mt-2 text-lg font-semibold">{tx(label)}</h2>{isWaitlistNotice(item)&&<p className="my-2 text-sm text-muted">{tx("This was an observed demo seat count. Seats may have changed; check current availability. No hold or priority is granted.")}</p>}
      <p className="my-2 text-sm text-muted">{item.imported?tx('Historical record'):tx(isGroupNotice(item)?'Status observed':'Recorded')+' '+new Date(item.recorded_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST'}</p>
      <div className="flex flex-wrap items-center gap-4"><a className={link} href={destination.url}>{tx(destination.label)}</a>{!item.read_at&&<button type="button" className={link} disabled={busy} onClick={()=>mark(item.id)}>{tx("Mark as read")}<span className="sr-only">: {tx(label)}</span></button>}</div>
     </li>
    })}</ol>
    <nav className="my-5 flex flex-wrap items-center justify-between gap-4" aria-label={tx("Notification pages")}>{history.length>0?<button type="button" className="ri-btn ri-btn-outline" onClick={()=>go(history.slice(0,-1))}>{tx("Newer")}</button>:<span/>}<span className="text-sm text-muted">{tx("Page")} {history.length+1}</span>{older?<button type="button" className="ri-btn ri-btn-outline" onClick={()=>go([...history,older])}>{tx("Older")}</button>:<span/>}</nav>
   </>}
  </section>
 </main></>
}
