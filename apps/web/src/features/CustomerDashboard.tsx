'use client'
import {useLocale} from '@/lib/locale'
import {privateText} from './privateLocale'
import {deadlineRead} from '@/lib/deadlineRead'
import {useEffect,useState} from 'react'
import {Header} from '@/components/Header';import {AccountSectionNav} from '@/components/AccountSectionNav'
import {RecentlyViewedTrips} from './RecentlyViewedTrips'
import {readCustomerSession} from '@/lib/customerSessionRead'
import {draftSummary,bookingSummary,joinSummary,type DraftSummary,type BookingSummary,type JoinSummary} from './dashboardSummary'
import styles from './DashboardEditorial.module.css'
type Slot<T>={state:'loading'}|{state:'error'}|{state:'ready';data:T}
type User={name:string;email:string}
const loading={state:'loading'} as const
const indiaDay=(ms:number)=>new Date(ms+330*60000).toISOString().slice(0,10)
function dateLabel(value:string){return new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(value+'T00:00:00Z'))}
function Arrow(){return <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>}
function Shortcut({href,title,detail}:{href:string;title:string;detail:string}){
 const {locale,t}=useLocale();const tx=(english:string)=>privateText(locale,english);return <a href={href} className={styles.shortcut}><div><strong>{tx(title)}</strong><p>{tx(detail)}</p></div><Arrow/></a>}
function Metric<T>({slot,label,number,detail,href,action,retry}:{slot:Slot<T>;label:string;number:(data:T)=>number;detail:(data:T)=>string;href:string;action:string;retry:()=>void}){
 const {locale,t}=useLocale();const tx=(english:string)=>privateText(locale,english)
 return <article className={styles.metric}><p className={styles.metricLabel}>{tx(label)}</p>
  {slot.state==='ready'?<><strong className={styles.metricCount}>{number(slot.data).toLocaleString('en-IN')}</strong><p>{tx(detail(slot.data))}</p></>:slot.state==='loading'?<><span className={styles.metricLoading} aria-hidden="true"/><p role="status">Checking records…</p></>:<><strong className={styles.metricError}>{tx("Unavailable")}</strong><p>{tx("Could not load this section.")} <button type="button" className={styles.textButton} onClick={retry}>{tx("Retry")}</button></p></>}
  <a className={styles.textLink} href={href}>{tx(action)} <Arrow/></a>
 </article>
}
const sections=[
 {title:'Explore & plan',links:[['/wishlist','Wishlist','Return to your saved journeys.'],['/collections','Travel collections','Organize public destinations and packages into separate private lists.'],['/collaborate','Trip Planning Circle','Plan public travel ideas with invited members.'],['/emi','Savings planner','Plan a saving target, not a loan.'],['/customize','Plan a Trip','Choose your destinations, stays and services.']]},
 {title:'Your trip records',links:[['/holds','Seat holds','Review ordinary demo holds and expiry.'],['/payments','Test payment history','Review test transactions only.'],['/reviews','Private demo reviews','View and manage your private feedback.']]},
 {title:'Account & help',links:[['/account/privacy','Privacy & data','Download a limited summary of your own records.'],['/notifications','Notifications','Read account and planning notices.'],['/support','Support','Find or create a local demo support request.'],['/become-partner','Partner application','Prepare a fictional partner profile.']]},
] as const
export function CustomerDashboard(){
 const {locale,t}=useLocale();const tx=(english:string)=>privateText(locale,english)
 const [user,setUser]=useState<User>(),[session,setSession]=useState<'loading'|'ready'|'error'>('loading'),[retry,setRetry]=useState(0),[name,setName]=useState('')
 const [drafts,setDrafts]=useState<Slot<DraftSummary>>(loading),[bookings,setBookings]=useState<Slot<BookingSummary>>(loading),[joins,setJoins]=useState<Slot<JoinSummary>>(loading),[wishlist,setWishlist]=useState<Slot<number>>(loading)
 const [notice,setNotice]=useState(''),[saving,setSaving]=useState(false),[profileError,setProfileError]=useState('')
 function refresh(){setRetry(n=>n+1)}
 useEffect(()=>{
  const c=new AbortController(),{signal}=c
  setSession('loading');setDrafts(loading);setBookings(loading);setJoins(loading);setWishlist(loading)
  const signedOut=()=>{c.abort();setUser(undefined);setSession('loading');location.replace('/login?returnTo=%2Faccount')}
  async function list<T>(path:string,parse:(value:unknown)=>T|null,set:(slot:Slot<T>)=>void){
   try{
    const response=await deadlineRead(path,{signal,cache:'no-store',credentials:'same-origin'},async r=>({status:r.status,ok:r.ok,data:r.ok?await r.json():null}))
    if(signal.aborted)return
    if(response.status===401){signedOut();return}
    if(!response.ok)throw Error()
    const parsed=parse(response.data)
    if(parsed===null)throw Error()
    if(!signal.aborted)set({state:'ready',data:parsed})
   }catch{if(!signal.aborted)set({state:'error'})}
  }
  async function load(){
   try{
    const response=await readCustomerSession()
    if(signal.aborted)return
    if(response.status===401){signedOut();return}
    if(response.status===403){const workspace=await deadlineRead('/api/auth/workspace',{signal,cache:'no-store'},async r=>({ok:r.ok}));if(workspace.ok){location.replace('/workspace');return}}
    if(!response.ok)throw Error()
    const profile:User=await response.json()
    if(!profile||typeof profile.name!=='string'||typeof profile.email!=='string')throw Error()
    if(signal.aborted)return
    setUser(profile);setName(profile.name);setSession('ready')
    // Fixed, authorized reads only. At most two requests concurrently; never per-record lookups.
    await Promise.all([list('/api/auth/trips',value=>draftSummary(value,indiaDay(Date.now())),setDrafts),list('/api/auth/bookings',bookingSummary,setBookings)])
    if(!signal.aborted)await Promise.all([list('/api/auth/group-reservations',value=>joinSummary(value,Date.now()),setJoins),list('/api/auth/wishlist',value=>Array.isArray(value)?value.length:null,setWishlist)])
   }catch{if(!signal.aborted){setUser(undefined);setSession('error')}}
  }
  void load();return()=>c.abort()
 },[retry])
 async function submit(action:'profile'|'logout'){
  if(saving)return
  setSaving(true);setNotice('');setProfileError('')
  try{
   const response=await fetch('/api/auth/'+action,{method:'POST',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},credentials:'same-origin',body:JSON.stringify(action==='profile'?{name:name.trim()}:{})})
   if(response.status===401||action==='logout'&&response.ok){setUser(undefined);location.replace('/login');return}
   if(!response.ok){setProfileError(response.status===400?'Check your display name and try again.':response.status===429?'Too many attempts. Try again shortly.':'Your account change was not saved. Please retry.');return}
   if(action==='profile'){setUser(old=>old?{...old,name:name.trim()}:old);setNotice('Profile saved.')}
  }catch{setProfileError('Account service unavailable. Please retry.')}finally{setSaving(false)}
 }
 return <><Header/><main lang={locale} id="main-content" tabIndex={-1} className={styles.customerShell}>
  {session==='loading'?<section className={styles.centerPanel}><h1>{tx("Your account")}</h1><p role="status">Checking your private account…</p></section>:session==='error'||!user?<section className={styles.centerPanel} role="alert"><h1>{tx("Account unavailable")}</h1><p>{tx("We couldn&apos;t load your private account. Try again, or sign in if your session has ended.")}</p><button className={styles.primary} type="button" onClick={refresh}>{tx("Retry")}</button><a className={styles.secondary} href="/login?returnTo=%2Faccount">{tx("Sign in")}</a></section>:<>
  <AccountSectionNav/><section className={styles.manageHero}><div><p className={styles.eyebrowLight}>{t('Manage your travel','మీ ప్రయాణ నిర్వహణ')}</p><h1>{tx('Welcome,')} {user.name}.</h1><p>{t('Resume planning, review reservations and manage your account.','ప్రణాళికను కొనసాగించండి, రిజర్వేషన్లను చూడండి, ఖాతాను నిర్వహించండి.')}</p></div><div className={styles.heroActions}><a href="/customize" className={styles.primary}>{tx('Plan a custom trip')} <Arrow/></a><a href="/packages" className={styles.secondary}>{tx('Explore packages')}</a></div></section>
  <p className={styles.disclosure}>{t('Demo records only. No real reservations, charges or confirmed travel.','ఇవి నమూనా రికార్డులు మాత్రమే. నిజమైన రిజర్వేషన్లు, చెల్లింపులు లేదా నిర్ధారిత ప్రయాణాలు కావు.')}</p>
  <section aria-labelledby="account-overview"><header className={styles.sectionHeader}><div><p className={styles.eyebrowLight}>{tx("Your overview")}</p><h2 id="account-overview">{tx("Where you stand")}</h2></div><button className={styles.textButton} type="button" onClick={refresh}>{tx("Refresh overview")}</button></header>
    <div className={styles.accountMetrics}>
     <Metric slot={wishlist} label="Wishlist" number={d=>d} detail={d=>d?"Saved journeys to explore again.":"No saved journeys yet. Use a heart on a tour to save it."} href="/wishlist" action="Open wishlist" retry={refresh}/><Metric slot={drafts} label="Trip drafts" number={d=>d.count} detail={d=>d.count?'Saved plans you can continue, not travel bookings.':'No saved drafts yet. Start planning whenever you’re ready.'} href="/trips" action="My trip drafts" retry={refresh}/>
     <Metric slot={bookings} label="Demo booking records" number={d=>d.count} detail={d=>d.count?t(d.active+' simulated · '+d.cancelled+' cancelled. No real travel fulfilled.',d.active+' నమూనా బుకింగ్‌లు · '+d.cancelled+' రద్దైనవి. నిజమైన ప్రయాణం జరగలేదు.'):'No demo bookings yet.'} href="/bookings" action="Booking history" retry={refresh}/>
     <Metric slot={joins} label="Join a Trip records" number={d=>d.count} detail={d=>d.count?t(d.held+' active holds · '+d.reserved+' reserved records. '+d.confirmed+' in confirmed demo batches.',d.held+' క్రియాశీల హోల్డ్‌లు · '+d.reserved+' రిజర్వేషన్ రికార్డులు. '+d.confirmed+' నిర్ధారిత నమూనా బ్యాచ్‌లలో ఉన్నాయి.'):'No group holds or reservations yet.'} href="/group-departures#my-reservations" action="My shared-trip records" retry={refresh}/>
    </div>
  </section>
  <div className={styles.customerLayout}><div>
   <section className={styles.panel}><div className={styles.sectionHeader}><div><p className={styles.eyebrowLight}>{tx("Continue planning")}</p><h2>{tx("Your next step")}</h2></div></div>
     {drafts.state==='loading'?<p role="status">Checking your saved plans…</p>:drafts.state==='error'?<p>{tx("Could not load your drafts.")} <button className={styles.textButton} type="button" onClick={refresh}>{tx("Retry")}</button></p>:drafts.data.next?<div className={styles.nextDraft}><div><span className={styles.badge}>{tx("Saved draft")}</span><h3 lang="en">{drafts.data.next.title}</h3><p>{dateLabel(drafts.data.next.date)} · {drafts.data.next.travelers} {tx(drafts.data.next.travelers===1?'traveller':'travellers')}</p><small>{tx("Planning date only; no booking confirmed.")}</small></div><a className={styles.primary} href={'/customize?id='+drafts.data.next.id}>{tx("Continue draft")} <Arrow/></a></div>:<div className={styles.empty}><h3>{tx(drafts.data.count?'No future-dated drafts':'No plans yet')}</h3><p>{tx(drafts.data.count?'Review existing drafts or start a new trip.':'Pick your destination, route and budget to make a new plan.')}</p><a className={styles.primary} href={drafts.data.count?'/trips':'/customize'}>{tx(drafts.data.count?'Review drafts':'Create a trip draft')} <Arrow/></a></div>}
     {bookings.state==='ready'&&bookings.data.latest&&<div className={styles.recent}><div><p className={styles.metricLabel}>{tx("Latest demo booking record")}</p><strong lang="en">{bookings.data.latest.title}</strong><p>{dateLabel(bookings.data.latest.date)} · {tx(bookings.data.latest.status==='simulated'?'Simulated record':'Simulated cancellation')}</p></div><a className={styles.textLink} href={'/bookings?id='+bookings.data.latest.id}>{tx("View record")} <Arrow/></a></div>}
   </section>
   {[sections[1],sections[0],sections[2]].map(section=><details className={styles.panel} key={section.title} open={section.title==='Your trip records'}><summary className={styles.manageSectionTitle}>{tx(section.title)}</summary><div className={styles.shortcuts}>{section.links.map(([href,title,detail])=><Shortcut key={href} href={href} title={title} detail={detail}/>)}</div></details>)}
  </div><aside id="profile" className={styles.profile} aria-labelledby="profile-heading"><p className={styles.eyebrowLight}>{tx("Account settings")}</p><h2 id="profile-heading">{tx("Your profile")}</h2><div className={styles.avatarRow}><span className={styles.avatar} aria-hidden="true">{user.name.trim().slice(0,1).toUpperCase()}</span><div><strong>{user.name}</strong><p lang="en">{user.email}</p></div></div>
   <form onSubmit={e=>{e.preventDefault();void submit('profile')}} className={styles.profileForm}><label>{tx("Display name")}<input name="name" required value={name} maxLength={80} autoComplete="name" onChange={e=>setName(e.target.value)}/></label><button className={styles.primary} disabled={saving||!name.trim()||name.trim()===user.name}>{saving?'Saving…':'Save profile'}</button></form>
   {notice&&<p className={styles.goodNotice} role="status">{tx(notice)}</p>}{profileError&&<p className={styles.warnNotice} role="alert">{tx(profileError)}</p>}
   <a href="/account/security" className={styles.secondary}>{tx("Account security")} <Arrow/></a><button className={styles.logout} disabled={saving} type="button" onClick={()=>void submit('logout')}>{tx("Sign out")}</button><small>{tx("Only use test credentials in this preview.")}</small>
  </aside></div><RecentlyViewedTrips accountPanel/>
 </>}
 </main></>
}
