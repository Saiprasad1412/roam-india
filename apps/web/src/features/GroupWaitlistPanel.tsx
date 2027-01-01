'use client'
import {useLocale} from '@/lib/locale'
import {publicTravelLabel} from './travelPublicLocale'
import {useEffect,useRef,useState} from 'react'
import {deadlineRead} from '@/lib/deadlineRead'
import {parseWaitlist,waitlistActive,waitlistMessage,waitlistOpportunity,type GroupWaitlistRow} from './groupWaitlist'
import type {Group} from './GroupDepartures'
import styles from './GroupWaitlist.module.css'

const endpoint='/api/auth/group-waitlist'
type WaitlistState='loading'|'guest'|'ready'|'error'
const format=new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
const dateLabel=(value:string)=>format.format(new Date(value+'T00:00:00Z'))

function useGroupWaitlist({returnTo,revision,onInventoryRefresh}:{returnTo:string;revision:number;onInventoryRefresh?:()=>void}){
 const [rows,setRows]=useState<GroupWaitlistRow[]>([]),[state,setState]=useState<WaitlistState>('loading'),[busy,setBusy]=useState(''),[notice,setNotice]=useState(''),[attempt,setAttempt]=useState(0)
 const writing=useRef(false)
 const refresh=()=>{setState('loading');setAttempt(n=>n+1)}
 useEffect(()=>{
  const controller=new AbortController(),{signal}=controller
  setState('loading')
  deadlineRead(endpoint,{cache:'no-store',credentials:'same-origin',signal},async response=>{
   if(signal.aborted)return
   if(response.status===401||response.status===403){setRows([]);setState('guest');return}
   if(!response.ok)throw Error()
   const result=parseWaitlist(await response.json())
   if(result===null)throw Error()
   if(!signal.aborted){setRows(result);setState('ready')}
  }).catch(()=>{if(!signal.aborted){setRows([]);setState('error')}})
  return()=>controller.abort()
 },[attempt,revision])
 async function mutate(action:'next'|'remove',id:string,seats?:number){
  if(writing.current||state!=='ready')return
  writing.current=true;setBusy(id);setNotice('')
  try{
   const response=await fetch(endpoint,{method:'POST',cache:'no-store',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},body:JSON.stringify(action==='next'?{action,id,seats}:{action,id}),signal:AbortSignal.timeout(12000)})
   if(response.status===401){location.assign('/login?returnTo='+encodeURIComponent(returnTo));return}
   if(response.status===409||response.status===404){setNotice('The request or seat inventory changed. Check the refreshed status before trying again.');refresh();onInventoryRefresh?.();return}
   if(!response.ok)throw Error()
   const result=parseWaitlist(await response.json())
   if(result===null)throw Error()
   setRows(result);setState('ready');refresh()
   setNotice(action==='next'?'Next-trip notification saved. No seats held or reserved.':'Waitlist request removed.')
  }catch{setNotice('Change not confirmed. Refresh and check your waitlist before trying again.');refresh()}
  finally{writing.current=false;setBusy('')}
 }
 return {rows,state,busy,notice,refresh,mutate}
}

export function GroupWaitlist({group,current=false,alreadyReserved=false,revision=0,onInventoryRefresh}:{group?:Group;current?:boolean;alreadyReserved?:boolean;revision?:number;onInventoryRefresh?:()=>void}){
 const {locale}=useLocale(),tr=(value:string)=>publicTravelLabel(locale,value)
 const returnTo=group?'/group-departures/'+group.id:'/group-departures'
 const model=useGroupWaitlist({returnTo,revision,onInventoryRefresh})
 const rows=group?model.rows.filter(row=>row.departure_id===group.id||row.next_route&&row.slug===group.slug):model.rows
 const active=rows.some(row=>row.next_route&&waitlistActive(row.status))
 const opportunity=!!group&&current&&!alreadyReserved&&waitlistOpportunity(group)
 const loading=model.state==='loading',disabled=loading||!!model.busy
 if(group&&!opportunity&&!rows.length&&model.state==='guest')return <section id="waitlist" className={styles.shell} lang={locale}><h2>{tr("Seat waitlist")}</h2><p>{tr("No waitlist is needed or available for this batch currently.")}</p></section>
 return <section id={group?'waitlist':'my-waitlist'} className={styles.shell} aria-labelledby={group?'waitlist-title':'my-waitlist-title'}>
  <header className={styles.header}><div><p className="ri-eyebrow">{tr(group?'For this departure':'Your private requests')}</p><h2 id={group?'waitlist-title':'my-waitlist-title'}>{tr(group?'Notify me about next trip':'My trip notifications')}</h2><p>{tr("Opt in once per route. If a later batch has a seat available, an in-app notification is recorded. Check current availability yourself. No automatic hold, booking, priority or external notification.")}</p></div><button className="ri-btn ri-btn-outline" type="button" disabled={disabled} onClick={()=>{model.refresh();onInventoryRefresh?.()}}>{tr("Refresh waitlist")}</button></header>
  {model.notice&&<p role="status" className={styles.notice}>{tr(model.notice)}</p>}
  {loading?<p role="status">{tr("Checking your waitlist.")}</p>:model.state==='error'?<p role="alert">{tr("Could not load your waitlist. ")}<button type="button" className={styles.text} onClick={model.refresh}>{tr("Retry")}</button></p>:model.state==='guest'?<p>{tr("Sign in to view or manage your waitlist. ")}<a className={styles.text} href={'/login?returnTo='+encodeURIComponent(returnTo)}>{tr("Sign in")}</a></p>:model.state==='ready'&&<div className={styles.list}>
   {!rows.length&&<p className={styles.subtle}>No saved waitlist requests{group?' for this batch':''}.</p>}
   {rows.map(row=><article className={styles.card} key={row.id}><div><span className={styles.badge}>{tr(row.status)}</span><h3 lang="en">{row.title}</h3><p>{dateLabel(row.date)} &bull; {row.next_route?"Later trip requested":row.seats+" historical seat(s) requested"}</p><p>{row.next_route?row.status==="Seats available"?"A later demo batch was observed with availability. Check current seats.":"Waiting for a later demo batch.":tr(waitlistMessage[row.status])}{row.remaining!==null?' '+row.remaining+' demo seats remaining at last check.':''}</p></div><div className={styles.actions}><a href={'/group-departures/'+(row.observed_departure||row.departure_id)} className="ri-btn ri-btn-outline">{tr(row.status==='Seats available'?'Check seats manually':'View departure')}</a>{waitlistActive(row.status)&&<button type="button" className="ri-btn ri-btn-outline" disabled={disabled} onClick={()=>void model.mutate('remove',row.id)}>{tr("Remove request")}</button>}</div></article>)}
  </div>}
  {opportunity&&!active&&model.state==='ready'&&<form className={styles.join} onSubmit={e=>{e.preventDefault();if(group)void model.mutate('next',group.id,1)}}><button type="submit" className="ri-btn ri-btn-primary" disabled={disabled}>Notify me about next trip</button><p>One opt-in per route. You are not holding a seat. A notice appears in your account when a later demo batch is observed with availability.</p></form>}
  {opportunity&&!active&&model.state==='guest'&&<p className={styles.subtle}>Sign in to receive an in-app notice about the next trip.</p>}
  {group&&alreadyReserved&&<p className={styles.subtle}>You already have a hold or reservation for this batch. Check My trip reservations instead.</p>}{group&&!alreadyReserved&&!opportunity&&!active&&model.state==='ready'&&<p className={styles.subtle}>No new waitlist request is eligible at present. Check and hold current seats instead if the batch is open.</p>}
 </section>
}


