'use client'
import {LineIcon} from './LineIcon'
import {useEffect,useRef,useState} from 'react'
import {usePathname} from 'next/navigation'
import {brand} from '../lib/brand'
import {readCustomerSession} from '../lib/customerSessionRead'
import {GUEST_WISHLIST_EVENT,GUEST_WISHLIST_KEY,readGuestWishlist} from '../lib/guestWishlist'
import {customerReturn} from '../lib/customerNavigation'
import {useLocale} from '@/lib/locale'
import {shellText} from '@/lib/shellLocale'
import './header-navigation.css'

const nav=[['/packages','Explore','destinations'],['/group-departures','Solo Trips',null],['/planner','Plan','packages']] as const
const exploreLinks=[['Tour Packages','/packages','Browse curated routes and tiers'],['Destinations','/destinations','Discover places and local highlights'],['Weekend getaways','/packages?days=2','Find a short break']] as const
const planLinks=[['Trip Finder','/planner','Get recommendations from existing tours'],['Build a custom trip','/customize','Choose your own route and services'],['Travel Services','/services','Explore stays, transport, food and guides'],['Trip Cost Calculator','/cost-calculator','Estimate your travel budget']] as const
const accountLinks=[['Trip dashboard','/account'],['Saved trip plans','/trips'],['My reservations','/bookings'],['Temporary holds','/holds'],['Settings','/account/security'],['Support','/support']] as const
export function Header(){
 const pathname=usePathname()
 const {locale,setLocale,t}=useLocale(),tr=(label:string)=>shellText(label,locale)
 const [mobile,setMobile]=useState(false),[menu,setMenu]=useState<'destinations'|'packages'|'account'|null>(null)
 const [session,setSession]=useState<'checking'|'guest'|'customer'|'staff'>('checking'),[count,setCount]=useState<number|null>(null),[guestCount,setGuestCount]=useState(0),[signOutBusy,setSignOutBusy]=useState(false),[signOutError,setSignOutError]=useState(''),[signInHref,setSignInHref]=useState('/login')
 const header=useRef<HTMLElement>(null),mobileToggle=useRef<HTMLButtonElement>(null),destToggle=useRef<HTMLButtonElement>(null),packageToggle=useRef<HTMLButtonElement>(null),accountToggle=useRef<HTMLButtonElement>(null)
 const countEventSeen=useRef(false)
 useEffect(()=>{
  const controller=new AbortController(),refreshGuest=()=>setGuestCount(readGuestWishlist().length)
  const refreshReturn=()=>setSignInHref('/login?returnTo='+encodeURIComponent(customerReturn('?returnTo='+encodeURIComponent(location.pathname+location.search+location.hash))))
  refreshGuest();refreshReturn();window.addEventListener('popstate',refreshReturn);window.addEventListener('roam:package-search-change',refreshReturn)
  const sync=(e:Event)=>{const n=(e as CustomEvent<{count:number}>).detail?.count;if(Number.isSafeInteger(n)&&n>=0){countEventSeen.current=true;setCount(n)}}
  const storage=(event:StorageEvent)=>{if(event.key===GUEST_WISHLIST_KEY||event.key===null)refreshGuest()}
  document.addEventListener('pointerdown',outside);window.addEventListener(GUEST_WISHLIST_EVENT,refreshGuest);window.addEventListener('storage',storage);window.addEventListener('roam:wishlist-count',sync)
  function outside(event:PointerEvent){if(event.target instanceof Node&&!header.current?.contains(event.target)){setMenu(null);setMobile(false)}}
  async function load(){try{const response=await readCustomerSession();if(controller.signal.aborted)return;if(response.ok){setSession('customer');if(!countEventSeen.current){const r=await fetch('/api/auth/wishlist',{cache:'no-store',signal:controller.signal});if(r.ok&&!controller.signal.aborted&&!countEventSeen.current){const rows=await r.json();if(Array.isArray(rows))setCount(rows.length)}}}else if(response.status===403)setSession('staff');else setSession('guest')}catch{if(!controller.signal.aborted){setSession(previous=>previous==='checking'?'guest':previous)}}}
  void load();return()=>{controller.abort();window.removeEventListener('popstate',refreshReturn);window.removeEventListener('roam:package-search-change',refreshReturn);document.removeEventListener('pointerdown',outside);window.removeEventListener(GUEST_WISHLIST_EVENT,refreshGuest);window.removeEventListener('storage',storage);window.removeEventListener('roam:wishlist-count',sync)}
 },[])
 const total=session==='customer'?count:session==='guest'?guestCount:null
 const active=(href:string)=>pathname===href||pathname.startsWith(href+'/')
 const sectionActive=(key:string|null,href:string)=>key==='destinations'?active('/packages')||active('/destinations'):key==='packages'?['/planner','/customize','/services','/hotels','/restaurants','/transport','/guides','/cost-calculator','/emi'].some(active):active(href)
 function close(){setMenu(null);setMobile(false)}
 function esc(){if(menu){const ref=menu==='account'?accountToggle:menu==='destinations'?destToggle:packageToggle;setMenu(null);ref.current?.focus()}else if(mobile){setMobile(false);mobileToggle.current?.focus()}}
 async function signOut(){if(signOutBusy)return;setSignOutBusy(true);setSignOutError('');try{const r=await fetch('/api/auth/logout',{method:'POST',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},body:'{}'});if(r.status===204||r.status===401){location.assign('/');return}throw Error()}catch{setSignOutError('Sign out not confirmed. Please retry.');setSignOutBusy(false)}}
 return <header ref={header} lang={locale} className="ri-header ri-navigation-v2" onKeyDown={event=>{if(event.key==='Escape'&&(menu||mobile)){event.preventDefault();esc()}}} onBlur={event=>{if(event.relatedTarget&&!event.currentTarget.contains(event.relatedTarget)){setMenu(null);setMobile(false)}}}>
   <div className="ri-header-inner"><a href="/" className="ri-brand" aria-label={tr(brand.name+' home')}><span className="ri-brand-mark"><svg width="31" height="31" viewBox="0 0 38 36" aria-hidden="true"><circle cx="23" cy="12" r="9" fill="#efbb80"/><path d="M1 23Q11 1 21 19L28 14L37 23ZM2 27Q11 23 20 27T36 27M7 32Q13 29 20 32T32 32" fill="#fff" stroke="#fff" strokeWidth="2"/></svg></span><span>{brand.name}</span></a>
   <button ref={mobileToggle} aria-expanded={mobile} aria-controls="navigation" className="ri-menu" onClick={()=>{setMobile(!mobile);setMenu(null)}}><LineIcon name={mobile?"close":"menu"} size={22}/><span>{tr(mobile?'Close':'Menu')}</span></button>
   <nav id="navigation" aria-label={tr("Main")} className={'ri-nav '+(mobile?'is-open':'')}>
    {nav.map(([href,label,key])=><div className="ri-nav-item" key={href}><div className="ri-nav-link-row">{key?<button type="button" ref={key==='destinations'?destToggle:packageToggle} aria-label={tr(label)} aria-expanded={menu===key} aria-controls={menu===key?'nav-'+key:undefined} className={'ri-task-toggle '+(sectionActive(key,href)?'is-current':'')} onClick={()=>setMenu(menu===key?null:key)}>{tr(label)}<LineIcon name="chevron-down" size={17}/></button>:<a href={href} aria-current={active(href)?'page':undefined} onClick={close}>{tr(label)}</a>}</div>{key&&menu===key&&<div id={'nav-'+key} className="ri-nav-dropdown ri-task-dropdown" aria-label={tr(label)}>{(key==='destinations'?exploreLinks:planLinks).map(([name,url,description])=><a key={url} href={url} onClick={close} aria-current={pathname===url?'page':undefined}><strong>{tr(name)}</strong><small>{tr(description)}</small></a>)}</div>}</div>)}
    <div className="ri-nav-actions"><label className="ri-locale-control"><span className="ri-locale-sr">{t("Language","భాష")}</span><select aria-label={t("Language","భాష")} value={locale} onChange={e=>setLocale(e.target.value==="te"?"te":"en")}><option value="en" lang="en">EN</option><option value="te" lang="te">తెలుగు</option></select></label><a href="/wishlist" className="ri-icon-link ri-nav-wishlist" aria-label={tr('Wishlist')+(total!==null?' ('+total+t(' saved',' సేవ్ చేసినవి')+')':'')} onClick={close}><LineIcon name="heart" size={20}/>{total!==null&&<span className="ri-nav-wishlist-count" aria-hidden="true">{total>99?'99+':total}</span>}<span className="ri-nav-wishlist-label">{tr("Wishlist")}</span></a>
    {session==='customer'||session==='staff'?<div className="ri-account-menu"><button type="button" ref={accountToggle} aria-expanded={menu==='account'} aria-controls={menu==='account'?'nav-account':undefined} className="ri-btn ri-btn-primary" onClick={()=>setMenu(menu==='account'?null:'account')}>{tr(session==='staff'?'Workspace':'My Account')}<LineIcon name="chevron-down" size={16}/></button>{menu==='account'&&<div className="ri-nav-dropdown ri-account-dropdown" id="nav-account" aria-label={tr("Account options")}>{session==='staff'?<a href="/workspace" onClick={close}>{tr("Workspace")}</a>:accountLinks.map(([label,url])=><a href={url} key={url} onClick={close}>{tr(label)}</a>)}<button type="button" disabled={signOutBusy} onClick={()=>void signOut()}>{tr(signOutBusy?'Signing out.':'Sign out')}</button>{signOutError&&<p role="alert">{tr(signOutError)}</p>}</div>}</div>:<a className="ri-btn ri-btn-primary" href={session==='guest'?signInHref:'/account'} onClick={close}>{tr(session==='guest'?'Sign In':'Account')}</a>}</div>
   </nav></div>{locale==="te"&&<p className="ri-locale-preview">తెలుగు ప్రివ్యూ — కొన్ని పేజీలు, ప్రయాణ వివరాలు ఇంకా ఇంగ్లీష్‌లో ఉన్నాయి.</p>}
 </header>
}
