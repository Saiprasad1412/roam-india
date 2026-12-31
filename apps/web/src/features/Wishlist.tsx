'use client'

import { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { SavedPackage } from '../../../../contracts/catalog'
import { Header } from '@/components/Header'
import { TravelPhoto } from '@/components/TravelPhoto'
import { money } from './tours'
import styles from '../app/journey-tools.module.css'
import './wishlist-heart.css'

function useSavedTrips() {
  const [items,setItems] = useState<SavedPackage[]>([])
  const [status,setStatus] = useState<'loading'|'ready'|'guest'|'error'>('loading')
  const [busy,setBusy] = useState(false)
  const [notice,setNotice] = useState('')
  const active = useRef<AbortController | null>(null)

  async function request(update?:{slug:string,saved:boolean}) {
    active.current?.abort()
    const controller = new AbortController()
    active.current = controller
    if (!update) setStatus('loading')
    setBusy(true)
    setNotice('')
    try {
      const response = await fetch('/api/auth/wishlist',{
        signal:controller.signal,cache:'no-store',
        ...(update && {method:'POST',body:JSON.stringify(update),
          headers:{'Content-Type':'application/json','X-Travel-Request':'1'}}),
      })
      if (controller.signal.aborted) return
      if (response.status === 401) {
        setItems([])
        setStatus('guest')
        if (update) location.assign('/login?returnTo='+encodeURIComponent(location.pathname))
        return
      }
      if (!response.ok) throw new Error()
      const data:SavedPackage[] = await response.json()
      if (controller.signal.aborted) return
      setItems(data)
      setStatus('ready')
      if (update) setNotice(update.saved ? 'Added to wishlist.' : 'Removed from wishlist.')
    } catch {
      if (!controller.signal.aborted) {
        setItems([])
        setStatus('error')
        setNotice(update?'Wishlist change not confirmed. Use the heart to retry.':'Could not load wishlist. Use the heart to retry.')
      }
    } finally { if (!controller.signal.aborted) setBusy(false) }
  }

  useEffect(() => {
    const refresh = (event:PageTransitionEvent) => { if(event.persisted)void request() }
    void request()
    window.addEventListener('pageshow',refresh)
    return () => {
      window.removeEventListener('pageshow',refresh)
      active.current?.abort()
    }
  },[])
  useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(''),4500);return()=>clearTimeout(timer)},[notice])
  return {items,status,busy,notice,request}
}

const Context = createContext<ReturnType<typeof useSavedTrips> | null>(null)

export function WishlistProvider({children}:{children:React.ReactNode}) {
  const state = useSavedTrips()
  return <Context.Provider value={state}>
    {children}
    {state.notice&&<div className={'ri-wishlist-toast '+(state.status==='error'?'error':'okay')} role={state.status==='error'?'alert':'status'}>{state.notice}</div>}
  </Context.Provider>
}

function SignIn({path}:{path:string}) {
  return <a className="inline-block py-3 font-semibold text-brand underline"
    href={'/login?returnTo='+encodeURIComponent(path)}>Sign in to save trips</a>
}

export function WishlistHeart({tour}:{tour:Pick<SavedPackage,'slug'|'title'>}){
 const {items,status,busy,request}=useContext(Context)!
 const saved=items.some(item=>item.slug===tour.slug)
 const label=saved?'Remove '+tour.title+' from wishlist':'Save '+tour.title+' to wishlist'
 if(status==='guest')return <a className="ri-wishlist-heart" href={'/login?returnTo='+encodeURIComponent('/packages/'+tour.slug)} aria-label={'Sign in to save '+tour.title} title="Sign in to save" onClick={event=>event.stopPropagation()}><Heart/></a>
 return <button type="button" className={'ri-wishlist-heart '+(saved?'is-saved':'')} aria-label={status==='error'?'Retry wishlist':status==='loading'?'Checking wishlist':label} aria-pressed={saved} aria-busy={busy||status==='loading'} title={status==='error'?'Retry wishlist':label} disabled={busy||status==='loading'} onClick={event=>{event.preventDefault();event.stopPropagation();void request(status==='error'?undefined:{slug:tour.slug,saved:!saved})}}><Heart filled={saved}/></button>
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
  const {items,status,busy,request,notice} = useContext(Context)!
  const heading=useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (notice) heading.current?.focus() },[notice])
  return <>
    <Header/>
    <main id="main-content" tabIndex={-1} className={styles.shell}>
      <div className={styles.breadcrumb}><a href="/">Home</a><span aria-hidden="true">/</span><a href="/account">Your account</a><span aria-hidden="true">/</span><span>Wishlist</span></div>
      <section className={styles.wishHero}><div><p className={styles.kicker}>YOUR TRAVEL COLLECTION</p><h1>Somewhere worth<br/> saving.</h1><p>Keep the journeys that catch your eye together. Pick up when you're ready, review each route and make the right trip yours.</p><a href="/packages" className="ri-btn ri-btn-light">Discover more journeys →</a></div><div className={styles.wishPhoto}><TravelPhoto region="Karnataka" destination="gokarna" hero/><span>Coastal Karnataka · destination reference</span></div></section>
      <div className={styles.wishHeading}><div><p className={styles.kicker}>YOUR SHORTLIST</p><h2 ref={heading} tabIndex={-1}>Saved journeys</h2></div>{status==='ready'&&<span>{items.length} {items.length===1?'journey':'journeys'} saved</span>}</div>
      {status==='loading'&&<div className={styles.status} role="status">Loading your saved journeys…</div>}
      {status==='guest'&&<section className={styles.wishEmpty}><div className={styles.emptyHeart}><Heart/></div><h3>Keep the places you love.</h3><p>Sign in to create your personal wishlist. Saved journeys will be available in your account when you return.</p><div className={styles.actionRow}><a className="ri-btn ri-btn-primary" href="/login?returnTo=%2Fwishlist">Sign in to save trips</a><a className="ri-btn ri-btn-outline" href="/packages">Explore tour packages</a></div></section>}
      {status==='error'&&<section className={styles.wishEmpty} role="alert"><h3>We couldn't load your wishlist.</h3><p>Your saved trips may still be in your account. Try again.</p><button className="ri-btn ri-btn-primary" disabled={busy} onClick={()=>request()}>Retry wishlist</button></section>}
      {status==='ready'&&!items.length&&<section className={styles.wishEmpty}><div className={styles.emptyHeart}><Heart/></div><h3>Your next adventure awaits.</h3><p>Save a trip from its package page to build a shortlist. Open a saved package to review its tiers and compare genuinely similar trips when available.</p><div className={styles.actionRow}><a className="ri-btn ri-btn-primary" href="/packages">Explore journeys →</a><a className="ri-btn ri-btn-outline" href="/planner">Find a trip</a></div></section>}
      {status==='ready'&&items.length>0&&<>
        <p className={styles.muted}>Your saved journeys are private. Open a package to review tiers and related trips. Rates are illustrative per person; no reservation is made.</p>
        <ul className={styles.resultGrid}>{items.map(item=>{
          const photo=savedPhotos[item.slug]
          return <li key={item.slug} className={styles.tripCard}>
            <div className={styles.cardPhoto}><a aria-label={'View '+item.title} href={'/packages/'+item.slug}><TravelPhoto region={item.region} destination={photo?.destination} imageKey={photo?.image}/></a><span>{item.days} {item.days===1?'day':'days'}</span><WishlistHeart tour={item}/></div>
            <div className={styles.cardBody}><p className={styles.kicker}>{item.region}</p><h3><a href={'/packages/'+item.slug}>{item.title}</a></h3><p className={styles.muted}>Starts in {item.pickup}</p><div className={styles.resultPrice}><small>From · indicative per person</small><strong>{money(item.price)}</strong></div><a className="ri-btn ri-btn-primary w-full" href={'/packages/'+item.slug}>Explore tour & tiers →</a></div>
          </li>
        })}</ul>

      </>}
      <section className={styles.bottomBanner}><div><p className={styles.kicker}>NEED INSPIRATION?</p><h2>Find a journey that fits.</h2><p>Tell us your trip length, travel group and budget to discover eligible tours.</p></div><a className="ri-btn ri-btn-light" href="/planner">Open trip finder →</a></section>
    </main>
  </>
}