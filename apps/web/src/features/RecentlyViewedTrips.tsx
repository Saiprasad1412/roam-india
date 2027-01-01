'use client'
import {useLocale} from '@/lib/locale'
import {discoveryText} from '@/features/discoveryLocale'
import {useEffect,useState} from 'react'
import {readCustomerSession} from '@/lib/customerSessionRead'
import {TravelPhoto} from '@/components/TravelPhoto'
import type {Tour,CatalogPage} from '../../../../contracts/catalog'
import {money} from './tours'
import {packagePriceRange} from './packagePricing'
import {readRecentViews,recordRecentView,clearRecentViews,RECENT_VIEW_KEY,RECENT_TRAVEL_EVENT} from './recentTravel'
import styles from './PackageSearch.module.css'

function validPublished(item:unknown,slug:string):item is Tour{
 if(!item||typeof item!=='object')return false
 const t=item as Tour
 return t.slug===slug&&t.demo===true&&t.currency==='INR'&&Number.isSafeInteger(t.price)&&t.price>0&&Number.isSafeInteger(t.days)&&t.days>0&&typeof t.title==='string'&&['Kerala','Andhra Pradesh','Telangana','Karnataka','Tamil Nadu'].includes(t.region)
}
export function RecentlyViewedTrips({currentSlug,accountPanel=false}:{currentSlug?:string;accountPanel?:boolean}){
 const {locale,t}=useLocale();const tx=(english:string)=>discoveryText(locale,english)
 const [guest,setGuest]=useState(false),[slugs,setSlugs]=useState<string[]>([]),[rows,setRows]=useState<Tour[]>([]),[loading,setLoading]=useState(false),[failed,setFailed]=useState(false),[notice,setNotice]=useState(''),[attempt,setAttempt]=useState(0)
 useEffect(()=>{
  let mounted=true
  async function check(record=false){
   try{
    const session=await readCustomerSession()
    if(!mounted)return
    const eligible=accountPanel?session.ok&&(await session.json())?.role==="customer":session.status===401
    if(!mounted)return
    if(!eligible){setGuest(false);setSlugs([]);setRows([]);return}
    setGuest(true)
    setSlugs(record&&!accountPanel&&currentSlug?recordRecentView(currentSlug):readRecentViews())
   }catch{if(mounted){setGuest(false);setSlugs([]);setRows([])}}
  }
  void check(true)
  const storage=(event:StorageEvent)=>{if(event.key===RECENT_VIEW_KEY||event.key===null)void check()}
  const restore=(event:PageTransitionEvent)=>{if(event.persisted)void check()}
  window.addEventListener('storage',storage);window.addEventListener('pageshow',restore)
  return()=>{mounted=false;window.removeEventListener('storage',storage);window.removeEventListener('pageshow',restore)}
 },[currentSlug,accountPanel])
 const key=slugs.filter(slug=>slug!==currentSlug).slice(0,4).join(',')
 useEffect(()=>{
  if(!guest||!key){setRows([]);setLoading(false);setFailed(false);return}
  const controller=new AbortController(),{signal}=controller, requested=key.split(',')
  async function load(){
   setLoading(true);setFailed(false);setRows([])
   try{
    const response=await fetch('/api/packages?view=cards&limit=24',{cache:'no-store',signal})
    if(!response.ok)throw Error('catalogue')
    const data:CatalogPage=await response.json()
    if(!Array.isArray(data.items))throw Error('catalogue')
    const results=await Promise.all(requested.map(async slug=>{
      const match=data.items.find(t=>validPublished(t,slug))
      if(match)return match
      // At most four public detail fallbacks if a catalogue grows beyond its first compact page.
      try{const r=await fetch('/api/packages/'+slug,{signal,cache:'no-store'});if(!r.ok)return null;const item=await r.json();return validPublished(item,slug)?item:null}catch{return null}
    }))
    if(!signal.aborted)setRows(results.filter((value):value is Tour=>value!==null))
   }catch{if(!signal.aborted){setRows([]);setFailed(true)}}
   finally{if(!signal.aborted)setLoading(false)}
  }
  void load()
  return()=>controller.abort()
 },[guest,key,attempt])
 function clear(){
  if(clearRecentViews()){setSlugs([]);setRows([]);setNotice('Recently viewed journeys cleared from this browser.')}
  else setNotice('This browser could not clear the recent view list.')
 }
 if(!guest||(!accountPanel&&!slugs.length&&!notice))return null
 return <section lang={locale} className={styles.recentViews} aria-label={tx("Recently viewed journeys")}>
   <div className={styles.recentHeading}><div><p className="ri-eyebrow">{tx("Continue exploring")}</p><h2>{tx("Recently viewed journeys")}</h2><p>{tx(accountPanel?'Public journeys previously viewed while signed out on this browser. Not private account history or synced to other devices.':'Only the public journeys viewed in this browser. Prices checked from the current catalogue.')}</p></div>{slugs.length>0&&<button type="button" className={styles.clear} onClick={clear}>{tx("Clear recently viewed")}</button>}</div>
   {notice&&<p role="status">{tx(notice)}</p>}{accountPanel&&!slugs.length&&<p className="text-sm text-muted">{tx("No public guest browsing history on this device.")} <a className="text-brand underline" href="/packages">{tx("Explore tour packages")}</a>.</p>}
   {loading&&<p role="status">Checking current catalogue prices…</p>}
   {failed&&<p role="alert">{tx("Recently viewed journey details could not load.")} <button className={styles.clear} onClick={()=>setAttempt(n=>n+1)}>{tx("Retry")}</button></p>}
   {!loading&&!failed&&slugs.length>0&&!rows.length&&<p className="text-sm text-muted">{tx(key?'No other recently viewed journey is currently published.':'Your next viewed journey will appear here.')}</p>}
   {rows.length>0&&<ul className={styles.recentViewGrid}>{rows.map(tour=><li key={tour.slug}><a href={'/packages/'+tour.slug}>
    <div className={styles.recentPhoto}><TravelPhoto region={tour.region} destination={tour.destination} imageKey={tour.slug==='canal-stay'?'kerala-hero':tour.image_key}/></div>
    <div><p className="ri-eyebrow">{tx(tour.region)}</p><h3 lang="en">{tour.title}</h3><p>{tour.days} {tx(tour.days===1?'day':'days')} · {tour.place}</p><strong>{money(packagePriceRange(tour).min)}{packagePriceRange(tour).max!==packagePriceRange(tour).min&&<> – {money(packagePriceRange(tour).max)}</>} / person</strong></div>
   </a></li>)}</ul>}
   {rows.length>0&&<p className="text-xs text-muted mt-3">{tx("Current illustrative price estimates, not reserved or locked rates.")}</p>}
 </section>
}