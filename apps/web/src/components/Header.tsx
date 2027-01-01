'use client'
import {LineIcon} from './LineIcon'
import {useEffect,useRef,useState} from 'react'
import {usePathname} from 'next/navigation'
import {brand} from '../lib/brand'
import {readCustomerSession} from '../lib/customerSessionRead'
import {customerReturn} from '../lib/customerNavigation'
import {useLocale} from '@/lib/locale'
import {shellText} from '@/lib/shellLocale'
import './header-navigation.css'

const nav=[['/packages','Explore'],['/group-departures','Solo Trips'],['/customize','Plan a Trip']] as const
const accountLinks=[['Trip dashboard','/account'],['Saved trip plans','/trips'],['My reservations','/bookings'],['Temporary holds','/holds'],['Settings','/account/security'],['Support','/support']] as const
export function Header(){
 const pathname=usePathname()
 const {locale,t}=useLocale(),tr=(label:string)=>shellText(label,locale)
 const [mobile,setMobile]=useState(false),[menu,setMenu]=useState<'account'|null>(null)
 const [session,setSession]=useState<'checking'|'guest'|'customer'|'staff'>('checking'),[signOutBusy,setSignOutBusy]=useState(false),[signOutError,setSignOutError]=useState(''),[signInHref,setSignInHref]=useState('/login')
 const header=useRef<HTMLElement>(null),mobileToggle=useRef<HTMLButtonElement>(null),accountToggle=useRef<HTMLButtonElement>(null)
 useEffect(()=>{
  const controller=new AbortController()
  const refreshReturn=()=>setSignInHref('/login?returnTo='+encodeURIComponent(customerReturn('?returnTo='+encodeURIComponent(location.pathname+location.search+location.hash))))
  refreshReturn();window.addEventListener('popstate',refreshReturn);window.addEventListener('roam:package-search-change',refreshReturn)
  document.addEventListener('pointerdown',outside)
  function outside(event:PointerEvent){if(event.target instanceof Node&&!header.current?.contains(event.target)){setMenu(null);setMobile(false)}}
  async function load(){try{const response=await readCustomerSession();if(controller.signal.aborted)return;if(response.ok)setSession('customer');else if(response.status===403)setSession('staff');else setSession('guest')}catch{if(!controller.signal.aborted){setSession(previous=>previous==='checking'?'guest':previous)}}}
  void load();return()=>{controller.abort();window.removeEventListener('popstate',refreshReturn);window.removeEventListener('roam:package-search-change',refreshReturn);document.removeEventListener('pointerdown',outside)}
 },[])
 const active=(href:string)=>pathname===href||pathname.startsWith(href+'/')
 function close(){setMenu(null);setMobile(false)}
 function esc(){if(menu){const ref=accountToggle;setMenu(null);ref.current?.focus()}else if(mobile){setMobile(false);mobileToggle.current?.focus()}}
 async function signOut(){if(signOutBusy)return;setSignOutBusy(true);setSignOutError('');try{const r=await fetch('/api/auth/logout',{method:'POST',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},body:'{}'});if(r.status===204||r.status===401){location.assign('/');return}throw Error()}catch{setSignOutError('Sign out not confirmed. Please retry.');setSignOutBusy(false)}}
 return <header ref={header} lang={locale} className="ri-header ri-navigation-v2" onKeyDown={event=>{if(event.key==='Escape'&&(menu||mobile)){event.preventDefault();esc()}}} onBlur={event=>{if(event.relatedTarget&&!event.currentTarget.contains(event.relatedTarget)){setMenu(null);setMobile(false)}}}>
   <div className="ri-header-inner"><a href="/" className="ri-brand" aria-label={tr(brand.name+' home')}><span className="ri-brand-mark"><svg width="31" height="31" viewBox="0 0 38 36" aria-hidden="true"><circle cx="23" cy="12" r="9" fill="#efbb80"/><path d="M1 23Q11 1 21 19L28 14L37 23ZM2 27Q11 23 20 27T36 27M7 32Q13 29 20 32T32 32" fill="#fff" stroke="#fff" strokeWidth="2"/></svg></span><span>{brand.name}</span></a>
   <button ref={mobileToggle} aria-expanded={mobile} aria-controls="navigation" className="ri-menu" onClick={()=>{setMobile(!mobile);setMenu(null)}}><LineIcon name={mobile?"close":"menu"} size={22}/><span>{tr(mobile?'Close':'Menu')}</span></button>
   <nav id="navigation" aria-label={tr("Main")} className={'ri-nav '+(mobile?'is-open':'')}>
    {nav.map(([href,label])=><div className="ri-nav-item" key={href}><div className="ri-nav-link-row"><a href={href} aria-current={active(href)||(href==="/packages"&&active("/destinations"))?"page":undefined} onClick={close}>{tr(label)}</a></div></div>)}
    <div className="ri-nav-actions">
    {session==='customer'||session==='staff'?<div className="ri-account-menu"><button type="button" ref={accountToggle} aria-expanded={menu==='account'} aria-controls={menu==='account'?'nav-account':undefined} className="ri-account-trigger" aria-label={tr(session==="staff"?"Workspace":"My Account")} onClick={()=>setMenu(menu==='account'?null:'account')}><LineIcon name="user" size={21}/><LineIcon name="chevron-down" size={14}/></button>{menu==='account'&&<div className="ri-nav-dropdown ri-account-dropdown" id="nav-account" aria-label={tr("Account options")}>{session==='staff'?<a href="/workspace" onClick={close}>{tr("Workspace")}</a>:accountLinks.map(([label,url])=><a href={url} key={url} onClick={close}>{tr(label)}</a>)}<button type="button" disabled={signOutBusy} onClick={()=>void signOut()}>{tr(signOutBusy?'Signing out.':'Sign out')}</button>{signOutError&&<p role="alert">{tr(signOutError)}</p>}</div>}</div>:<a className="ri-account-trigger" aria-label={tr(session==="guest"?"Sign In":"Account")} href={session==='guest'?signInHref:'/account'} onClick={close}><LineIcon name="user" size={21}/><span>{tr(session==='guest'?'Sign In':'Account')}</span></a>}</div>
   </nav></div>{locale==="te"&&<p className="ri-locale-preview">తెలుగు ప్రివ్యూ — కొన్ని పేజీలు, ప్రయాణ వివరాలు ఇంకా ఇంగ్లీష్‌లో ఉన్నాయి.</p>}
 </header>
}
