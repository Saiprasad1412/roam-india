'use client'

import { useEffect,useRef,useState } from 'react'
import { usePathname } from 'next/navigation'
import { brand } from '../lib/brand'
import {readCustomerSession} from '../lib/customerSessionRead'

const nav=[['/destinations','Destinations'],['/packages','Packages'],['/group-departures','Group trips'],['/services','Services'],['/planner','Trip finder'],['/customize','Customize']] as const

export function Header() {
  const [open,setOpen]=useState(false)
  const [session,setSession]=useState<'checking'|'guest'|'customer'|'staff'>('checking')
  const toggle=useRef<HTMLButtonElement>(null)
  const pathname=usePathname()
  useEffect(()=>{
    const controller=new AbortController()
    async function read(){
      try{
        const response=await readCustomerSession()
        if(controller.signal.aborted)return
        if(response.ok){setSession('customer');return}
        if(response.status===403){setSession('staff');return}
        setSession('guest')
      }catch{if(!controller.signal.aborted)setSession('guest')}
    }
    void read()
    return()=>controller.abort()
  },[])
  return <header className="ri-header" onKeyDown={event=>{
    if(open&&event.key==='Escape'){setOpen(false);toggle.current?.focus()}
  }} onBlur={event=>{if(event.relatedTarget&&!event.currentTarget.contains(event.relatedTarget))setOpen(false)}}>
    <div className="ri-header-inner">
      <a href="/" className="ri-brand" aria-label={brand.name+' home'}>
        <span className="ri-brand-mark"><svg width="31" height="31" viewBox="0 0 38 36" aria-hidden="true">
          <circle cx="23" cy="12" r="9" fill="#efbb80"/><path d="M1 23Q11 1 21 19L28 14L37 23ZM2 27Q11 23 20 27T36 27M7 32Q13 29 20 32T32 32" fill="#fff" stroke="#fff" strokeWidth="2"/>
        </svg></span>
        <span>{brand.name}</span>
      </a>
      <button ref={toggle} aria-expanded={open} aria-controls="navigation" className="ri-menu" onClick={()=>setOpen(!open)}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">{open?<path d="M5 5l14 14M19 5L5 19"/>:<path d="M3 6h18M3 12h18M3 18h18"/>}</svg><span>{open?'Close':'Menu'}</span>
      </button>
      <nav id="navigation" aria-label="Main" className={'ri-nav '+(open?'is-open':'')}>
        {nav.map(([href,label])=><a key={href} href={href} aria-current={pathname===href||pathname.startsWith(href+'/')?'page':undefined} onClick={()=>setOpen(false)}>{label}</a>)}
        <div className="ri-nav-actions">
          <a href="/wishlist" className="ri-icon-link" aria-label="Wishlist"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M20.8 8.6C20.8 13.5 12 18.7 12 18.7S3.2 13.5 3.2 8.6C3.2 4.5 8.5 3.2 12 7c3.5-3.8 8.8-2.5 8.8 1.6Z"/></svg><span className="lg:sr-only">Wishlist</span></a>
          <a className="ri-btn ri-btn-primary" href={session==='guest'?'/login':session==='staff'?'/workspace':'/account'}>{session==='guest'?'Sign in':session==='staff'?'Workspace':session==='customer'?'My account':'Account'}<span aria-hidden="true"> ↗</span></a>
        </div>
      </nav>
    </div>
  </header>
}
