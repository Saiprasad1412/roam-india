'use client'
import {useLocale} from '@/lib/locale'
import {privateText} from './privateLocale'

import { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { SavedPackage, Tour } from '../../../../contracts/catalog'
import { readGuestWishlist, writeGuestWishlist, nextGuestWishlist, syncGuestWishlist, GUEST_WISHLIST_KEY } from '@/lib/guestWishlist'
import { Header } from '@/components/Header'
import { TravelPhoto } from '@/components/TravelPhoto'
import { money } from './tours'
import dynamic from 'next/dynamic'
import { visibleWishlist, changedWishlistPrices, undoScopeMatches, confirmedWishlistUndo, type WishlistSort } from './wishlistView'
import styles from '../app/journey-tools.module.css'
import './wishlist-heart.css'
const ShareShortlist=dynamic(()=>import('./SharePlanningSummary').then(module=>module.ShareShortlist),{ssr:false,loading:()=> <button type='button' disabled className='ri-btn ri-btn-outline'>Share shortlist</button>})

async function loadGuestItems(slugs:string[],signal:AbortSignal):Promise<SavedPackage[]>{
 const result=await Promise.all(slugs.map(async slug=>{
  try{
   const response=await fetch('/api/packages/'+slug,{cache:'no-store',signal})
   if(!response.ok)return null
   const item:Tour=await response.json()
   if(item.slug!==slug||!item.title)return null
   return {slug:item.slug,title:item.title,region:item.region,price:item.price,days:item.days,pickup:item.pickup,saved_at:''} satisfies SavedPackage
  }catch{return null}
 }))
 return result.filter((value):value is SavedPackage=>value!==null)
}
function useSavedTrips() {
  const [items,setItems] = useState<SavedPackage[]>([])
  const [guestSlugs,setGuestSlugs]=useState<string[]>([])
  const [status,setStatus] = useState<'loading'|'ready'|'guest'|'error'>('loading')
  const [busy,setBusy] = useState(false)
  const [notice,setNotice] = useState('')
  const [undo,setUndo]=useState<{slug:string;scope:'guest'|'ready';saved:boolean}>()
  const [refreshed,setRefreshed]=useState<number>()
  const [priceChanges,setPriceChanges]=useState<Record<string,number>>({})
  const previousItems=useRef<SavedPackage[]>([])
  function receive(latest:SavedPackage[]){
    setPriceChanges(changedWishlistPrices(previousItems.current,latest))
    previousItems.current=latest
    setItems(latest)
    setRefreshed(Date.now())
  }
  const active = useRef<AbortController | null>(null)

  async function request(update?:{slug:string,saved:boolean},expectedScope?:'guest'|'ready') {
    if(expectedScope&&!undoScopeMatches(expectedScope,status))return
    active.current?.abort()
    const controller = new AbortController()
    active.current = controller
    if (!update&&(status==='loading'||status==='error')) setStatus('loading')
    setUndo(undefined)
    setBusy(true)
    setNotice('')
    async function guest(){
     let slugs=readGuestWishlist()
     if(update){
      const next=nextGuestWishlist(slugs,update.slug,update.saved)
      if(update.saved&&!next.includes(update.slug))setNotice('Your browser shortlist is full. Remove a saved journey first.')
      else if(!writeGuestWishlist(next))setNotice('Your browser could not store this journey. Sign in to save it securely.')
      else {if(!expectedScope){const inverse=confirmedWishlistUndo(slugs.includes(update.slug),next.includes(update.slug),update.saved);if(inverse!==null)setUndo({slug:update.slug,scope:'guest',saved:inverse})}slugs=next;setNotice(update.saved?'Saved to this browser.':'Removed from this browser.')}
     }
     setGuestSlugs(slugs)
     const local=location.pathname==='/wishlist'?await loadGuestItems(slugs,controller.signal):[]
     if(controller.signal.aborted)return
     receive(local)
     setStatus('guest')
     if(location.pathname==='/wishlist'&&local.length<slugs.length&&!update)setNotice('Some saved journeys could not be loaded. Try again later.')
    }
    try {
      if(status==='guest'&&update){await guest();return}
      const response=await fetch('/api/auth/wishlist',{
        signal:controller.signal,cache:'no-store',credentials:'same-origin',
        ...(update&&{method:'POST',body:JSON.stringify(update),headers:{'Content-Type':'application/json','X-Travel-Request':'1'}})
      })
      if(controller.signal.aborted)return
      if(response.status===401){previousItems.current=[];setItems([]);if(update&&(status==='ready'||expectedScope==='ready')){setStatus('guest');setGuestSlugs(readGuestWishlist());setNotice('Your account session ended. Sign in to update its wishlist.');return}await guest();return}
      if(!response.ok)throw Error()
      const data:SavedPackage[]=await response.json()
      if(controller.signal.aborted)return
      setGuestSlugs(readGuestWishlist())
      if(update&&!expectedScope){const inverse=confirmedWishlistUndo(previousItems.current.some(item=>item.slug===update.slug),data.some(item=>item.slug===update.slug),update.saved);if(inverse!==null)setUndo({slug:update.slug,scope:'ready',saved:inverse})}
      receive(data)
      window.dispatchEvent(new CustomEvent('roam:wishlist-count',{detail:{count:data.length}}))
      setStatus('ready')
      if(update)setNotice(data.some(item=>item.slug===update.slug)===update.saved?(update.saved?'Added to wishlist.':'Removed from wishlist.'):'Wishlist change not confirmed. Check your saved journeys.')
    } catch {
      if(!controller.signal.aborted){
        setItems([])
        setStatus('error')
        setNotice(update?'Wishlist change not confirmed. Use the heart to retry.':'Could not load wishlist. Use the heart to retry.')
      }
    } finally {if(!controller.signal.aborted)setBusy(false)}
  }
  async function mergeBrowser(){
    setBusy(true)
    await syncGuestWishlist()
    await request()
  }
  useEffect(()=>{
    const refresh=(event:PageTransitionEvent)=>{if(event.persisted)void request()}
    const storage=(event:StorageEvent)=>{if(event.key===GUEST_WISHLIST_KEY||event.key===null)void request()}
    void request()
    window.addEventListener('pageshow',refresh)
    window.addEventListener('storage',storage)
    return()=>{window.removeEventListener('pageshow',refresh);window.removeEventListener('storage',storage);active.current?.abort()}
  },[])
  useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(''),6500);return()=>clearTimeout(timer)},[notice])
  useEffect(()=>{if(!undo)return;const timer=setTimeout(()=>setUndo(undefined),6500);return()=>clearTimeout(timer)},[undo])
  async function undoLast(){if(!undo||busy||!undoScopeMatches(undo.scope,status))return;await request({slug:undo.slug,saved:undo.saved},undo.scope)}
  return {items,guestSlugs,status,busy,notice,request,mergeBrowser,undo,undoLast,refreshed,priceChanges}
}

const Context = createContext<ReturnType<typeof useSavedTrips> | null>(null)

export function WishlistProvider({children}:{children:React.ReactNode}) {
 const {locale,t}=useLocale();const tx=(english:string)=>privateText(locale,english)
  const state = useSavedTrips()
  return <Context.Provider value={state}>
    {children}
    {state.notice&&<div className={'ri-wishlist-toast '+(state.status==='error'?'error':'okay')} lang={locale} role={state.status==='error'?'alert':'status'}>{tx(state.notice)}{state.undo&&<button className="ri-wishlist-undo" type="button" disabled={state.busy} onClick={state.undoLast}>{tx("Undo")}</button>}</div>}
  </Context.Provider>
}

function SignIn({path}:{path:string}) {
 const {locale,t}=useLocale();const tx=(english:string)=>privateText(locale,english)
  return <a className="inline-block py-3 font-semibold text-brand underline"
    href={'/login?returnTo='+encodeURIComponent(path)}>{tx("Sign in to save trips")}</a>
}

export function WishlistHeart({tour,inline=false}:{tour:Pick<SavedPackage,'slug'|'title'>;inline?:boolean}){
 const {locale,t}=useLocale();const tx=(english:string)=>privateText(locale,english)
 const {items,guestSlugs,status,busy,request}=useContext(Context)!
 const saved=status==='guest'?guestSlugs.includes(tour.slug):items.some(item=>item.slug===tour.slug)
 const label=saved?t('Remove '+tour.title+' from wishlist',tour.title+' విష్‌లిస్ట్ నుంచి తొలగించండి'):t('Save '+tour.title+' to wishlist',tour.title+' విష్‌లిస్ట్‌లో సేవ్ చేయండి')
 return <button lang={locale} type="button" className={'ri-wishlist-heart '+(inline?'ri-wishlist-inline ':'')+(saved?'is-saved':'')} aria-label={status==='error'?tx('Retry wishlist'):status==='loading'?tx('Checking wishlist'):label} aria-pressed={saved} aria-busy={busy||status==='loading'} title={status==='error'?tx('Retry wishlist'):label} disabled={busy||status==='loading'} onClick={event=>{event.preventDefault();event.stopPropagation();void request(status==='error'?undefined:{slug:tour.slug,saved:!saved})}}><Heart filled={saved}/>{inline&&<span>{tx(status==="error"?"Retry":status==="loading"?"Checking":saved?"Saved":"Save")}</span>}</button>
}
const savedPhotos:Record<string,{destination:string,image?:string}>={
  'lake-cruise':{destination:'alappuzha',image:'kerala'},'canal-stay':{destination:'alappuzha',image:'kerala-hero'},
  'coffee-walk':{destination:'araku'},'hill-trails':{destination:'araku'},'old-city':{destination:'hyderabad'},'food-trail':{destination:'hyderabad'},
  'south-coastal-karnataka':{destination:'gokarna'},'south-mysuru-coorg':{destination:'mysuru'},'south-warangal-day':{destination:'warangal'},
  'south-vizag-araku':{destination:'vizag'},'south-kerala-circuit':{destination:'munnar'},'south-madurai-kodai':{destination:'madurai'},'south-rameswaram-loop':{destination:'rameswaram'},
}
function Heart({filled=false}:{filled?:boolean}){
  return <svg width="25" height="25" viewBox="0 0 24 24" fill={filled?'currentColor':'none'} stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M12 20.5 4.6 13.2A5.4 5.4 0 0 1 12 5.4a5.4 5.4 0 0 1 7.4 7.8Z"/></svg>
}
export function SavedTrips() {
 const {locale,t}=useLocale();const tx=(english:string)=>privateText(locale,english)
  const {items,guestSlugs,status,busy,request,notice,mergeBrowser,refreshed,priceChanges} = useContext(Context)!
  const [region,setRegion]=useState('')
  const [duration,setDuration]=useState('')
  const [sort,setSort]=useState<WishlistSort>('recent')
  const visible=visibleWishlist(items,region,duration,sort,status==='guest')
  const activeFilters=Boolean(region||duration)
  const heading=useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (notice) heading.current?.focus() },[notice])
  return <>
    <Header/>
    <main lang={locale} id="main-content" tabIndex={-1} className={styles.shell}>
      <div className={styles.breadcrumb}><a href="/">{tx("Home")}</a><span aria-hidden="true">/</span><a href="/account">{tx("Your account")}</a><span aria-hidden="true">/</span><span>{tx("Wishlist")}</span></div>
      <section className={styles.wishHero}><div><p className={styles.kicker}>{tx("YOUR TRAVEL COLLECTION")}</p><h1>{locale==="te"?"మీకు నచ్చిన ప్రయాణాలు":<>Somewhere worth<br/> saving.</>}</h1><p>{tx("Keep the journeys that catch your eye together. Pick up when you're ready, review each route and make the right trip yours.")}</p><a href="/packages" className="ri-btn ri-btn-light">{t("Discover more journeys","మరిన్ని ప్రయాణాలు చూడండి")} →</a></div><div className={styles.wishPhoto}><TravelPhoto region="Karnataka" destination="gokarna" hero/><span>Coastal Karnataka · destination reference</span></div></section>
      {locale==="te"&&<p className={styles.muted}>కేటలాగ్ పేర్లు, ప్రయాణ వివరాలు ప్రస్తుతం ఇంగ్లీష్‌లో ఉన్నాయి.</p>}<div className="my-4 flex flex-wrap items-center justify-between gap-3"><p className={styles.muted}>{tx("Want separate lists for different trips?")}</p><a className="ri-btn ri-btn-outline" href="/collections">{tx("Travel collections")}</a></div><div className={styles.wishHeading}><div><p className={styles.kicker}>{tx("YOUR SHORTLIST")}</p><h2 ref={heading} tabIndex={-1}>{tx("Saved journeys")}</h2></div>{(status==='ready'||status==='guest')&&<span>{items.length} {tx(items.length===1?'journey':'journeys')} saved</span>}</div>
      {status==='loading'&&<div className={styles.status} role="status">Loading your saved journeys…</div>}
      {status==='guest'&&<section className={styles.wishEmpty}><div className={styles.emptyHeart}><Heart/></div><h3>{tx(guestSlugs.length?'Your browser shortlist':'Keep the places you love.')}</h3><p>{tx(guestSlugs.length?'These journeys are saved only in this browser. Sign in when you want them added to your account for later.':'Tap the heart on any package to save it here without an account. Sign in any time to keep your collection across visits.')}</p><div className={styles.actionRow}><a className="ri-btn ri-btn-primary" href="/login?returnTo=%2Fwishlist">{tx(guestSlugs.length?'Sign in & keep my shortlist':'Sign in')}</a><a className="ri-btn ri-btn-outline" href="/packages">{tx("Explore tour packages")}</a></div></section>}
      {status==='ready'&&guestSlugs.length>0&&<section className={styles.status}><p>{t(guestSlugs.length+" journeys are still saved only in this browser. Add them to this account?",guestSlugs.length+" ప్రయాణాలు ఇంకా ఈ బ్రౌజర్‌లో మాత్రమే ఉన్నాయి. ఈ ఖాతాలో జోడించాలా?")}</p><button className="ri-btn ri-btn-primary mt-3" disabled={busy} onClick={mergeBrowser}>{tx("Add browser shortlist to my account")}</button></section>}
      {status==='error'&&<section className={styles.wishEmpty} role="alert"><h3>{tx("We couldn't load your wishlist.")}</h3><p>{tx("Your saved trips may still be in your account. Try again.")}</p><button className="ri-btn ri-btn-primary" disabled={busy} onClick={()=>request()}>{tx("Retry wishlist")}</button></section>}
      {status==='guest'&&guestSlugs.some(slug=>!items.some(item=>item.slug===slug))&&<div className={styles.status}><p>{tx("Some saved journey details are currently unavailable.")}</p>{guestSlugs.filter(slug=>!items.some(item=>item.slug===slug)).map(slug=><div key={slug} className="flex flex-wrap items-center justify-between gap-3 mt-3"><span>{slug.replaceAll('-',' ')}</span><button className="ri-btn ri-btn-outline" type="button" disabled={busy} onClick={()=>request({slug,saved:false})}>{tx("Remove saved journey")}</button></div>)}</div>}
      {status==='ready'&&!items.length&&<section className={styles.wishEmpty}><div className={styles.emptyHeart}><Heart/></div><h3>{tx("Your next adventure awaits.")}</h3><p>{tx("Save a trip from its package page to build a shortlist. Open a saved package to review its tiers and compare genuinely similar trips when available.")}</p><div className={styles.actionRow}><a className="ri-btn ri-btn-primary" href="/packages">{t("Explore journeys","ప్రయాణాలు చూడండి")} →</a><a className="ri-btn ri-btn-outline" href="/planner">{tx("Find a trip")}</a></div></section>}
      {(status==='ready'||status==='guest')&&items.length>0&&<>
        <p className={styles.muted}>{tx(status==='guest'?'This browser shortlist does not create a reservation.':'Your saved journeys are private.')} {tx("Open a package to review tiers and related trips. Rates are illustrative per person; no reservation is made.")}</p>
        <div className="flex flex-wrap justify-end my-3"><ShareShortlist items={items}/></div>
        <section className={styles.wishControls} aria-label={tx("Filter and sort saved journeys")}>
          <label>{tx("Region")}<select value={region} onChange={e=>setRegion(e.target.value)} className={styles.field}><option value="">{tx("All regions")}</option>{[...new Set(items.map(item=>item.region))].sort().map(r=><option key={r} value={r}>{tx(r)}</option>)}</select></label>
          <label>{tx("Trip length")}<select value={duration} onChange={e=>setDuration(e.target.value)} className={styles.field}><option value="">{tx("Any duration")}</option>{[...new Set(items.map(item=>item.days))].sort((a,b)=>a-b).map(days=><option key={days} value={days}>{days} {tx(days===1?'day':'days')}</option>)}</select></label>
          <label>{tx("Sort by")}<select value={sort} onChange={e=>setSort(e.target.value as WishlistSort)} className={styles.field}><option value="recent">{tx("Recently saved")}</option><option value="price-low">{tx("Price: low to high")}</option><option value="price-high">{tx("Price: high to low")}</option><option value="shortest">{tx("Shortest journeys")}</option></select></label>
          <button type="button" className="ri-btn ri-btn-outline" disabled={busy} onClick={()=>request()}>{busy?'Refreshing…':'Refresh prices'}</button>
        </section>
        <p className={styles.muted} role="status">{visible.length} of {items.length} saved journeys shown{refreshed?' · Published rates checked '+new Date(refreshed).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}):''}. Current indicative catalogue estimates, not locked rates.</p>
        {activeFilters&&<button type="button" className={styles.textButton} onClick={()=>{setRegion('');setDuration('')}}>{tx("Clear filters")}</button>}
        {!visible.length&&<div className={styles.emptyState}><h3>{tx("No saved journeys match these filters.")}</h3><button className="ri-btn ri-btn-outline mt-3" type="button" onClick={()=>{setRegion('');setDuration('')}}>{tx("Show all saved journeys")}</button></div>}
        <ul className={styles.resultGrid}>{visible.map(item=>{
          const photo=savedPhotos[item.slug]
          return <li key={item.slug} className={styles.tripCard}>
            <div className={styles.cardPhoto}><a aria-label={'View '+item.title} href={'/packages/'+item.slug}><TravelPhoto region={item.region} destination={photo?.destination} imageKey={photo?.image}/></a><span>{item.days} {item.days===1?'day':'days'}</span><WishlistHeart tour={item}/></div>
            <div className={styles.cardBody}><p className={styles.kicker}>{item.region}</p><h3><a href={'/packages/'+item.slug}>{item.title}</a></h3><p className={styles.muted}>{tx("Starts in")} {item.pickup}</p><div className={styles.resultPrice}><small>From · indicative per person</small><strong>{money(item.price)}</strong>{priceChanges[item.slug]!==undefined&&<span role="status">{tx("Updated since last check: was")} {money(priceChanges[item.slug])}</span>}</div><a className="ri-btn ri-btn-primary w-full" href={'/packages/'+item.slug}>{t("Explore tour & tiers","టూర్, టియర్లు చూడండి")} →</a></div>
          </li>
        })}</ul>

      </>}
      <section className={styles.bottomBanner}><div><p className={styles.kicker}>{tx("NEED INSPIRATION?")}</p><h2>{tx("Find a journey that fits.")}</h2><p>{tx("Tell us your trip length, travel group and budget to discover eligible tours.")}</p></div><a className="ri-btn ri-btn-light" href="/planner">{t("Open trip finder","ట్రిప్ ఫైండర్ తెరవండి")} →</a></section>
    </main>
  </>
}