'use client'
import {useLocale} from '@/lib/locale'
import {wishlistChromeText} from './wishlistChromeLocale'

import { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { SavedPackage, Tour } from '../../../../contracts/catalog'
import { readGuestWishlist, writeGuestWishlist, nextGuestWishlist, syncGuestWishlist, GUEST_WISHLIST_KEY } from '@/lib/guestWishlist'
import { changedWishlistPrices, undoScopeMatches, confirmedWishlistUndo } from './wishlistView'
import './wishlist-heart.css'

async function loadGuestItems(slugs:string[],signal:AbortSignal):Promise<SavedPackage[]>{
 const result=await Promise.all(slugs.map(async (slug):Promise<SavedPackage|null>=>{
  try{
   const response=await fetch('/api/packages/'+slug,{cache:'no-store',signal})
   if(!response.ok)return null
   const item:Tour=await response.json()
   if(item.slug!==slug||!item.title)return null
   return {slug:item.slug,title:item.title,region:item.region,price:item.price,price_range:item.price_range,days:item.days,pickup:item.pickup,saved_at:''} satisfies SavedPackage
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

export function useWishlist(){return useContext(Context)!}

export function WishlistProvider({children}:{children:React.ReactNode}) {
 const {locale}=useLocale();const tx=(english:string)=>wishlistChromeText(locale,english)
  const state = useSavedTrips()
  return <Context.Provider value={state}>
    {children}
    {state.notice&&<div className={'ri-wishlist-toast '+(state.status==='error'?'error':'okay')} lang={locale} role={state.status==='error'?'alert':'status'}>{tx(state.notice)}{state.undo&&<button className="ri-wishlist-undo" type="button" disabled={state.busy} onClick={state.undoLast}>{tx("Undo")}</button>}</div>}
  </Context.Provider>
}

export function WishlistHeart({tour,inline=false}:{tour:Pick<SavedPackage,'slug'|'title'>;inline?:boolean}){
 const {locale,t}=useLocale();const tx=(english:string)=>wishlistChromeText(locale,english)
 const {items,guestSlugs,status,busy,request}=useContext(Context)!
 const saved=status==='guest'?guestSlugs.includes(tour.slug):items.some(item=>item.slug===tour.slug)
 const label=saved?t('Remove '+tour.title+' from wishlist',tour.title+' విష్‌లిస్ట్ నుంచి తొలగించండి'):t('Save '+tour.title+' to wishlist',tour.title+' విష్‌లిస్ట్‌లో సేవ్ చేయండి')
 return <button lang={locale} type="button" className={'ri-wishlist-heart '+(inline?'ri-wishlist-inline ':'')+(saved?'is-saved':'')} aria-label={status==='error'?tx('Retry wishlist'):status==='loading'?tx('Checking wishlist'):label} aria-pressed={saved} aria-busy={busy||status==='loading'} title={status==='error'?tx('Retry wishlist'):label} disabled={busy||status==='loading'} onClick={event=>{event.preventDefault();event.stopPropagation();void request(status==='error'?undefined:{slug:tour.slug,saved:!saved})}}><Heart filled={saved}/>{inline&&<span>{tx(status==="error"?"Retry":status==="loading"?"Checking":saved?"Saved":"Save")}</span>}</button>
}
export function Heart({filled=false}:{filled?:boolean}){
  return <svg width="25" height="25" viewBox="0 0 24 24" fill={filled?'currentColor':'none'} stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M12 20.5 4.6 13.2A5.4 5.4 0 0 1 12 5.4a5.4 5.4 0 0 1 7.4 7.8Z"/></svg>
}


