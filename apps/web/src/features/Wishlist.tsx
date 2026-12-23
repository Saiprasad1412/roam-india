'use client'

import { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { SavedPackage } from '../../../../contracts/catalog'
import { Header } from '@/components/Header'
import { TravelPhoto } from '@/components/TravelPhoto'
import { money } from './tours'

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
      }
    } finally { if (!controller.signal.aborted) setBusy(false) }
  }

  useEffect(() => {
    const refresh = () => { void request() }
    refresh()
    window.addEventListener('pageshow',refresh)
    return () => {
      window.removeEventListener('pageshow',refresh)
      active.current?.abort()
    }
  },[])
  return {items,status,busy,notice,request}
}

const Context = createContext<ReturnType<typeof useSavedTrips> | null>(null)

export function WishlistProvider({children}:{children:React.ReactNode}) {
  const state = useSavedTrips()
  return <Context.Provider value={state}>
    {children}
    <p className="sr-only" role="status">{state.notice}</p>
  </Context.Provider>
}

function SignIn({path}:{path:string}) {
  return <a className="inline-block py-3 font-semibold text-brand underline"
    href={'/login?returnTo='+encodeURIComponent(path)}>Sign in to save trips</a>
}

export function SaveButton({tour}:{tour:Pick<SavedPackage,'slug'|'title'>}) {
  const {items,status,busy,request} = useContext(Context)!
  const saved = items.some(item => item.slug===tour.slug)
  if (status==='guest') return <SignIn path={'/packages/'+tour.slug}/>
  return <button disabled={busy} className="mb-3 min-h-11 cursor-pointer text-left font-semibold text-brand underline disabled:opacity-60"
    onClick={() => request(status==='error' ? undefined : {slug:tour.slug,saved:!saved})}>
    {status==='loading' ? 'Checking wishlist…' : status==='error' ? 'Wishlist unavailable · Retry' :
      saved ? 'Remove from wishlist' : 'Save to wishlist'}
    <span className="sr-only"> — {tour.title}</span>
  </button>
}

export function SavedTrips() {
  const {items,status,request,notice} = useContext(Context)!
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (notice) heading.current?.focus() },[notice])
  return <>
    <Header/>
    <main className="mx-auto max-w-7xl px-5 py-10 lg:px-10">
      <a className="text-brand underline" href="/account">Your account</a>
      <h1 ref={heading} tabIndex={-1} className="my-5 text-4xl font-semibold">My wishlist</h1>
      <p className="mb-5 text-muted">Demo prices per person. Saving a trip does not reserve it.</p>
      {status==='loading' && <p role="status">Loading saved trips…</p>}
      {status==='guest' && <SignIn path="/wishlist"/>}
      {status==='error' && <p role="alert">Wishlist unavailable. <button className="underline" onClick={() => request()}>Retry</button></p>}
      {status==='ready' && (!items.length ? <p>No saved trips are currently available.</p> :
        <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map(item => <li key={item.slug}>
            <a className="block hover:underline" href={'/packages/'+item.slug}>
              <div className="relative aspect-[1.85] overflow-hidden rounded-xl"><TravelPhoto region={item.region}/></div>
              <h2 className="mt-3 text-xl font-semibold">{item.title}</h2>
            </a>
            <p className="my-2">{money(item.price)} · {item.days} days · Pickup in {item.pickup}</p>
            <SaveButton tour={item}/>
          </li>)}
        </ul>)}
      <a href="/packages" className="mt-6 inline-block font-semibold text-brand underline">Browse packages →</a>
    </main>
  </>
}
