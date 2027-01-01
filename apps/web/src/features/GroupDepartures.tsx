'use client'
import {useLocale} from '@/lib/locale'
import {publicTravelLabel} from './travelPublicLocale'
import {deadlineRead} from '@/lib/deadlineRead'
import {useEffect,useMemo,useRef,useState} from 'react'
import {Header} from '@/components/Header'
import {TravelPhoto} from '@/components/TravelPhoto'
import type {Tour} from '../../../../contracts/catalog'
import {money} from './tours'
import styles from './GroupDeparturesEditorial.module.css'
import {groupAvailability,availabilityCheckedLabel} from './groupAvailability'
import {GroupWaitlist} from './GroupWaitlistPanel'
import {waitlistOpportunity} from './groupWaitlist'
export interface Group {id:string;slug:string;title:string;destination:string;region:Tour['region'];days:number;pickup:string;end_city:string;route_stops:string[];date:string;remaining:number;capacity:number;booked:number;held:number;state:string;confirmation_deadline:string;price:number;price_basis:string;stay:string;demo:true}
export interface Reservation {id:string;slug:string;title:string;date:string;deadline:string;seats:number;price:number;total:number;held_until:string;state:string;reservation:string}
export type Action='hold'|'reserve'|'cancel'
const regions=['Kerala','Andhra Pradesh','Telangana','Karnataka','Tamil Nadu']
const dateFormat=new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
const holdFormat=new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit',timeZone:'Asia/Kolkata'})
export function dateLabel(value:string){const d=new Date(value+'T00:00:00Z');return Number.isNaN(d.getTime())?value:dateFormat.format(d)}
export function holdLabel(value:string){const d=new Date(value);return Number.isNaN(d.getTime())?'See current hold status':holdFormat.format(d)+' IST'}
export function Icon({name}:{name:'arrow'|'users'|'date'|'pin'|'clock'|'search'|'check'|'info'|'route'|'close'}){
 const paths:Record<typeof name,string>={arrow:'M4 12h15m-6-6 6 6-6 6',users:'M16 21v-3a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v3m6-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm6 3a4 4 0 0 1 4 4v3m-3-10a4 4 0 0 0 0-8',date:'M4 6h16v15H4zM8 3v6m8-6v6M4 11h16',pin:'M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11zm0-8a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 5v4l3 2',search:'M10.5 3a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15zm5.5 13 5 5',check:'m5 12 4 4L19 6',info:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 8v5m0-8v1',route:'M6 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm12 14a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM6 7v3a3 3 0 0 0 3 3h6a3 3 0 0 1 3 3v1',close:'m6 6 12 12M18 6 6 18'}
 return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>
}
function stateClass(state:string){return state==='Confirmed'?styles.confirmed:state==='Cancelled'||state==='Batch cancelled'?styles.cancelled:state==='Completed'?styles.completed:styles.filling}
export function departureLabel(state:string){return state==='Filling up'?'Tentative departure':state==='Confirmed'?'Demo departure confirmed':state==='Cancelled'?'Departure cancelled':state==='Completed'?'Demo departure completed':'Departure status unavailable'}
export function StateBadge({state}:{state:string}){const {locale}=useLocale();return <span className={styles.state+' '+stateClass(state)}><span aria-hidden="true"/>{publicTravelLabel(locale,departureLabel(state))}</span>}
export function AvailabilityBadge({row}:{row:Group}){
 const {locale}=useLocale(),tr=(value:string)=>publicTravelLabel(locale,value)
 const {availability}=groupAvailability(row)
 const palette=availability==='Open for booking'||availability==='Accepting travellers'?styles.open:availability==='Filling up'?styles.progress:availability==='Few seats left'?styles.limited:availability==='Cancelled'?styles.cancelled:availability==='Fully booked'?styles.full:styles.completed
 return <span className={styles.state+' '+palette}><span aria-hidden="true"/>{tr(availability)}</span>
}
export function SeatInventory({row}:{row:Group}){
 const {locale}=useLocale(),tr=(value:string)=>publicTravelLabel(locale,value)
 const availability=groupAvailability(row)
 if(!availability.validInventory)return <div className={styles.inventory}><p className={styles.batchNote}>{tr("Seat inventory cannot be verified. Refresh before reserving.")}</p></div>
 const reserved=row.booked/row.capacity*100,held=row.held/row.capacity*100
 return <div className={styles.inventory}>
   <div className={styles.inventoryTop}><strong>{row.remaining} of {row.capacity} {availability.canHold?'seats available':'seats unfilled'}</strong><span>{row.booked} reserved · {reserved===100?100:Math.min(99.9,Math.round(reserved*10)/10)}%</span></div>
   <div role="meter" aria-label="Seats reserved towards full-batch confirmation" aria-valuemin={0} aria-valuemax={row.capacity} aria-valuenow={row.booked} aria-valuetext={row.booked+' reserved, '+row.held+' held, '+row.remaining+' remaining of '+row.capacity} className={styles.meter}><span className={styles.reservedSegment} style={{width:reserved+'%'}}/><span className={styles.heldSegment} style={{width:held+'%'}}/></div>
   <div className={styles.legend}><span><i className={styles.reservedDot}/>{row.booked} reserved</span><span><i className={styles.heldDot}/>{row.held} held</span><span><i className={styles.availableDot}/>{row.remaining} remaining</span></div>
   {availability.availability==='Temporarily unavailable'&&<p className={styles.temporaryNote}>{tr("Seats are temporarily held. A hold is not a reservation; the batch is not confirmed.")}</p>}
 </div>
}
function GroupCard({row,busy,change,refreshing}:{row:Group;busy:string;refreshing:boolean;change:(action:Action,id:string,seats?:number)=>Promise<void>}){
 const {locale}=useLocale(),tr=(value:string)=>publicTravelLabel(locale,value)
 const [quantity,setQuantity]=useState('1')
 const cap=Math.min(12,row.remaining),units=Number(quantity),valid=Number.isInteger(units)&&units>=1&&units<=cap
 const availability=groupAvailability(row)
 const eligible=availability.canHold
 const dateName=row.state==='Filling up'?'Tentative departure':row.state==='Confirmed'?'Confirmed demo departure':'Scheduled demo date'
 return <article className={styles.card}>
   <a className={styles.photo} href={'/group-departures/'+row.id} aria-label={'View itinerary for '+row.title}><TravelPhoto region={row.region} destination={row.destination}/><span className={styles.photoCaption}>Destination area photograph</span><span className={styles.photoBadge}><AvailabilityBadge row={row}/></span></a>
   <div className={styles.cardBody}>
     <div className={styles.cardMeta}><span>{row.region}</span><span><Icon name="clock"/>{row.days} {row.days===1?'day':'days'}{row.days>1?' · '+(row.days-1)+' nights':''}</span></div>
     <h3 lang="en"><a href={'/group-departures/'+row.id}>{row.title}</a></h3>
     <p className={styles.route} lang="en"><Icon name="route"/>{row.route_stops.length?row.route_stops.join(' → '):row.pickup+' → '+row.end_city}</p>
     <div className={styles.dateRow}><Icon name="date"/><div><span>{dateName}</span><strong>{dateLabel(row.date)}</strong></div><div><span>{row.state==='Filling up'?'Cutoff · 00:00 IST':'Batch cutoff'}</span><strong>{dateLabel(row.confirmation_deadline)}</strong></div></div>
     <div className={styles.meetup}><Icon name="pin"/><div><span>{tr("Fixed meetup: ")}<strong>{row.pickup}</strong></span><span>{tr("Return: ")}<strong>{row.end_city}</strong></span></div></div>
     <div className={styles.operationalBadge}><StateBadge state={row.state}/></div><SeatInventory row={row}/>
     <p className={styles.batchNote}>{row.state==='Filling up'?(locale==='te'?row.capacity+' '+"\u0c38\u0c40\u0c1f\u0c4d\u0c32\u0c41 \u0c17\u0c21\u0c41\u0c35\u0c41\u0c32\u0c4b\u0c2a\u0c41 \u0c30\u0c3f\u0c1c\u0c30\u0c4d\u0c35\u0c4d \u0c05\u0c2f\u0c3f\u0c28\u0c2a\u0c4d\u0c2a\u0c41\u0c21\u0c47 \u0c2c\u0c4d\u0c2f\u0c3e\u0c1a\u0c4d \u0c28\u0c3f\u0c30\u0c4d\u0c27\u0c3e\u0c30\u0c3f\u0c02\u0c1a\u0c2c\u0c21\u0c41\u0c24\u0c41\u0c02\u0c26\u0c3f; \u0c24\u0c3e\u0c24\u0c4d\u0c15\u0c3e\u0c32\u0c3f\u0c15 \u0c39\u0c4b\u0c32\u0c4d\u0c21\u0c4d\u200c\u0c32\u0c41 \u0c32\u0c46\u0c15\u0c4d\u0c15\u0c32\u0c4b\u0c15\u0c3f \u0c30\u0c3e\u0c35\u0c41.":'The departure confirms only when all '+row.capacity+' seats are reserved before the cutoff; temporary holds do not count.'):row.state==='Confirmed'?'All seats reserved. Demo batch confirmed; no real travel booking.':row.state==='Cancelled'?'This fictional departure was cancelled. No new reservations.':'Closed demo batch; no proof of actual travel.'}</p>
     <div className={styles.cardActions}><div className={styles.price}><span>{tr("Demo rate")}</span><strong>{money(row.price)}</strong><small> / person</small></div><a href={'/group-departures/'+row.id} className={styles.details}>{tr("View details")} <Icon name="arrow"/></a></div>
     <details className={styles.cardPriceDetails}><summary>{locale==="te"?"ధరలో లేనివి":"Rate exclusions"}</summary><p className={styles.pricePolicy}>{tr("Illustrative demo rate. Taxes and independent travel to meetup excluded.")}</p></details>{eligible?<form className={styles.holdForm} onSubmit={e=>{e.preventDefault();if(valid&&!refreshing)void change('hold',row.id,Number(new FormData(e.currentTarget).get('seats')))}}><label htmlFor={'seats-'+row.id}>{tr("Seats")}<input id={'seats-'+row.id} name="seats" type="number" min={1} max={cap} value={quantity} onChange={e=>setQuantity(e.target.value)} required/></label><div><span className={styles.estimate}>{valid?money(row.price*units)+' estimate for '+units+' '+(units===1?'seat':'seats'):'Choose 1–'+cap+' seats'}</span><button className={styles.primary} disabled={!!busy||!valid||refreshing}>{busy===row.id?'Holding…':'Hold seats'} <Icon name="arrow"/></button></div></form>:<div className={styles.closed}>{availability.availability==='Temporarily unavailable'?'Seats temporarily held · check again later':availability.availability+' · reservations closed'}</div>}
     {!refreshing&&waitlistOpportunity(row)&&<a href={'/group-departures/'+row.id+'#waitlist'} className={styles.textLink}>Need more seats? Check waitlist <Icon name="arrow"/></a>}
   </div>
 </article>
}
export function ReservationCard({item,busy,change,batchId}:{item:Reservation;busy:string;batchId?:string;change:(action:Action,id:string,seats?:number)=>Promise<void>}){
 const {locale}=useLocale(),tr=(value:string)=>publicTravelLabel(locale,value)
 const held=item.reservation==='Held'&&item.state==='Filling up',cancellable=['Held','Reserved'].includes(item.reservation)&&item.state==='Filling up'
 return <article className={styles.reservation}>
   <div><div className={styles.reservationBadges}><StateBadge state={item.state}/><span className={styles.reservationStatus}>{tr(item.reservation)}</span></div><h3 lang="en"><a href={batchId?'/group-departures/'+batchId:'/group-departures#departures'}>{item.title}</a></h3><p><Icon name="date"/>{dateLabel(item.date)} <span>·</span> {item.seats} {item.seats===1?'seat':'seats'}</p>{held&&<p className={styles.expiry}>Hold expires: {holdLabel(item.held_until)}</p>}</div>
   <div className={styles.reservationValue}><span>Demo total</span><strong>{money(item.total)}</strong><small>{money(item.price)} / seat</small></div>
   {(held||cancellable)&&<div className={styles.reservationActions}>{held&&<button disabled={!!busy} className={styles.primary} onClick={()=>void change('reserve',item.id)}>{busy===item.id?'Updating…':'Confirm demo reservation'}</button>}{cancellable&&<button disabled={!!busy} className={styles.secondary} onClick={()=>void change('cancel',item.id)}>{tr("Cancel")}</button>}</div>}
 </article>
}
export function GroupDepartures(){
 const {locale}=useLocale(),tr=(value:string)=>publicTravelLabel(locale,value)
 const [region,setRegion]=useState(''),[q,setQ]=useState(''),[date,setDate]=useState(''),[state,setState]=useState(''),[rows,setRows]=useState<Group[]|null>(null),[error,setError]=useState(''),[retry,setRetry]=useState(0),[busy,setBusy]=useState(''),[notice,setNotice]=useState(''),[mine,setMine]=useState<Reservation[]>([])
 const [reservationStatus,setReservationStatus]=useState<'loading'|'ready'|'guest'|'error'>('loading')
 const [lastChecked,setLastChecked]=useState<number|null>(null),[refreshing,setRefreshing]=useState(true),[publicRefresh,setPublicRefresh]=useState(0)
 const queryRef=useRef('')
 const keys=useRef(new Map<string,string>()),reservationHeading=useRef<HTMLHeadingElement>(null),focusReservation=useRef(false)
 useEffect(()=>{
   const c=new AbortController();setRefreshing(true);setError('')
   const queryKey=JSON.stringify([q,region]);if(queryRef.current!==queryKey){queryRef.current=queryKey;setRows(null);setLastChecked(null)}
   const timer=setTimeout(()=>{
     deadlineRead('/api/group-departures?'+new URLSearchParams({region,q}),{signal:c.signal,cache:'no-store'},async r=>{if(!r.ok)throw Error();const data=await r.json();if(!Array.isArray(data))throw Error();if(!c.signal.aborted){setRows(data);setLastChecked(Date.now());setRefreshing(false)}}).catch(()=>{if(!c.signal.aborted){setError('Trip availability is currently unavailable.');setRefreshing(false)}})
   },180)
   return()=>{clearTimeout(timer);c.abort()}
 },[region,q,retry,publicRefresh])
 useEffect(()=>{
   const c=new AbortController();setReservationStatus('loading')
     deadlineRead('/api/auth/group-reservations',{cache:'no-store',signal:c.signal},async r=>{if(c.signal.aborted)return;if(r.status===401||r.status===403){setMine([]);setReservationStatus('guest');return}if(!r.ok)throw Error();const data=await r.json();if(!Array.isArray(data))throw Error();if(!c.signal.aborted){setMine(data);setReservationStatus('ready')}}).catch(()=>{if(!c.signal.aborted){setMine([]);setReservationStatus('error')}})
   return()=>c.abort()
 },[retry])
 useEffect(()=>{if(mine.length&&focusReservation.current){focusReservation.current=false;reservationHeading.current?.focus();reservationHeading.current?.scrollIntoView({block:'start'})}},[mine])
 const dates=useMemo(()=>Array.from(new Set(rows?.map(row=>row.date)??[])).sort(),[rows])
 const states=useMemo(()=>Array.from(new Set(rows?.map(row=>row.state)??[])),[rows])
 const filtered=useMemo(()=>rows?.filter(row=>(!date||row.date===date)&&(!state||row.state===state))??[],[rows,date,state])
 const activeFilters=!!(region||q||date||state)
 function clear(){setRegion('');setQ('');setDate('');setState('')}
 async function change(action:Action,id:string,seats?:number){
  if(busy||(action==='hold'&&(refreshing||!!error)))return
  setBusy(id);setNotice('');const tag=id+':'+seats,key=keys.current.get(tag)||crypto.randomUUID();keys.current.set(tag,key)
  try{
   const res=await fetch('/api/auth/group-reservations',{method:'POST',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},body:JSON.stringify(action==='hold'?{action,id,seats,key}:{action,id})})
   if(res.status===401){location.assign('/login?returnTo='+encodeURIComponent(action==='hold'?'/group-departures/'+id:'/group-departures'));return}
   if(res.status===409||res.status===404){setNotice('Batch or hold is no longer eligible for that action. Refreshing inventory.');setRefreshing(true);setRetry(n=>n+1);return}
   if(!res.ok)throw Error()
   keys.current.delete(tag)
   if(action==='hold')focusReservation.current=true
   setNotice(action==='hold'?'Seats held for up to 10 minutes. Confirm your demo reservation below.':action==='reserve'?'Demo reservation saved. Trip only confirms when the full batch joins.':'Demo reservation cancelled.')
   setRefreshing(true);setRetry(n=>n+1)
  }catch{setNotice('Change not confirmed. Check your reservations before retrying.');setRefreshing(true);setRetry(n=>n+1)}finally{setBusy('')}
 }
 return <><Header/><main id="main-content" tabIndex={-1} className={styles.shell} lang={locale}>
   <nav aria-label={locale==="te"?"పేజీ మార్గం":"Breadcrumb"} className={styles.crumb}><a href="/">{locale==="te"?"హోమ్":"Home"}</a> <span aria-hidden="true">/</span> {locale==="te"?"సోలో ట్రిప్స్":"Solo Trips"}</nav>
   <section className={styles.hero} aria-labelledby="group-title">
     <div className={styles.heroCopy}><p className={styles.eyebrow}>{locale==="te"?"సోలో ట్రిప్స్ · నిర్దిష్ట తేదీల సమూహ ప్రయాణాలు":"SOLO TRIPS · FIXED-DATE SHARED BATCHES"}</p><h1 id="group-title">{locale==="te"?"ఒంటరిగా ప్రయాణించండి.":"Travel solo."}<br/><em>{locale==="te"?"కలిసి అన్వేషించండి.":"Explore together."}</em></h1><p>{locale==="te"?"ఒంటరిగా లేదా స్నేహితులతో సీట్లు ఎంచుకుని, ముందుగా పరిచయం లేని ప్రయాణికులతో డెమో బ్యాచ్‌లో చేరండి. బ్యాచ్ పూర్తిగా నిండితేనే తేదీ నిర్ధారించబడుతుంది.":"Join other travelers you may not know, on a curated South India route. Individuals and small groups can reserve seats; the demo departure confirms only when the batch fills."}</p><div className={styles.heroActions}><a href="#departures" className={styles.lightButton}>{tr("Browse trips")} <Icon name="arrow"/></a><a className={styles.heroLink} href="#my-reservations">{tr("My trip reservations")}</a></div><p className={styles.heroNotice}><Icon name="info"/> {locale==="te"?"కల్పిత ప్రణాళిక ప్రివ్యూ · నిజమైన బుకింగ్ లేదా ఛార్జీ లేదు":"Fictional planning preview · no actual reservations or charges"}</p></div>
     <div className={styles.heroMedia}><TravelPhoto region="Karnataka" imageKey="gokarna" hero sizes="(max-width:760px) 100vw, 55vw"/><span className={styles.heroCaption}>Gokarna coastline · destination photograph</span><div className={styles.heroInset}><TravelPhoto region="Kerala" imageKey="munnar"/><span>Munnar tea country</span></div></div>
   </section>
   {locale==="te"&&<p lang="te" className="text-sm text-muted my-2">{tr("English catalogue details and names remain unchanged.")}</p>}
   <section className={styles.orientation} aria-label={locale==="te"?"ఎలా చేరాలి":"How to join"}><div><span className={styles.stepIcon}><Icon name="date"/></span><div><strong>{locale==="te"?"1. తేదీ ఎంచుకోండి":"1. Choose a date"}</strong><p>{locale==="te"?"మార్గం, సమావేశ స్థలం, గడువు చూడండి.":"Check route, meetup and cutoff."}</p></div></div><div><span className={styles.stepIcon}><Icon name="users"/></span><div><strong>{locale==="te"?"2. డెమో సీట్లు రిజర్వ్ చేయండి":"2. Reserve demo seats"}</strong><p>{locale==="te"?"ఒంటరిగా ఒకటి, బృందంతో మరిన్ని సీట్లు.":"Hold seats, then confirm your demo reservation."}</p></div></div><div><span className={styles.stepIcon}><Icon name="check"/></span><div><strong>{locale==="te"?"3. బ్యాచ్ నిండితే నిర్ధారణ":"3. Batch fills and confirms"}</strong><p>{locale==="te"?"గడువులోగా అన్ని సీట్లు నిండాలి.":"Every seat must be reserved by cutoff."}</p></div></div></section>
   {notice&&<div className={styles.notice} role="status"><Icon name="info"/>{tr(notice)}</div>}
   <section id="departures" className={styles.departures} aria-labelledby="departures-title">
     <header className={styles.sectionHeader}><div><h2 id="departures-title">{locale==="te"?"బ్యాచ్ తేదీలు, సీట్లు":"Batch dates and seats"}</h2><p>{tr("Shared Essential-tier trips, fixed meetups and actual demo seat counts. Dates in India (IST); no live booking.")}</p></div><a href="#how-it-works" className={styles.textLink}>{tr("Before you join")} <Icon name="arrow"/></a></header>
     <div className={styles.filters} role="group" aria-label="Filter trips">
       <label><span>{tr("Search route")}</span><div className={styles.searchInput}><Icon name="search"/><input type="search" placeholder="City, region or route" value={q} maxLength={100} onChange={e=>setQ(e.target.value)}/></div></label>
       <label><span>{tr("Region")}</span><select value={region} onChange={e=>setRegion(e.target.value)}>{['',...regions].map(r=><option key={r} value={r}>{r||tr('All regions')}</option>)}</select></label>
       <label><span>{tr("Departure date")}</span><select value={date} onChange={e=>setDate(e.target.value)}><option value="">{tr("Any date")}</option>{date&&!dates.includes(date)&&<option value={date}>{dateLabel(date)}</option>}{dates.map(d=><option value={d} key={d}>{dateLabel(d)}</option>)}</select></label>
       <label><span>{tr("Departure status")}</span><select value={state} onChange={e=>setState(e.target.value)}><option value="">{tr("Any status")}</option>{state&&!states.includes(state)&&<option value={state}>{tr(departureLabel(state))}</option>}{states.map(s=><option value={s} key={s}>{tr(departureLabel(s))}</option>)}</select></label>
       {activeFilters&&<button type="button" className={styles.textButton} onClick={clear}>{tr("Clear filters")} <Icon name="close"/></button>}
     </div>
     <div className={styles.resultsMeta} role="status"><strong>{error?'Availability unavailable':refreshing?'Checking availability…':rows?filtered.length+' '+(filtered.length===1?'departure':'departures')+' found':'Loading trips…'}</strong><div className={styles.checkMeta}><span>{lastChecked?'Last checked: '+availabilityCheckedLabel(lastChecked):'Availability not yet checked'}{refreshing&&lastChecked?' (refreshing)':error&&lastChecked?' (last loaded result)':''}</span><button type="button" className={styles.textButton} disabled={refreshing} onClick={()=>{setRefreshing(true);setPublicRefresh(n=>n+1)}}>{tr("Refresh availability")}</button></div></div>
     {error?<div className={styles.empty} role="alert"><h3>{tr(error)}</h3><p>{tr("Check back shortly or retry the catalogue.")}</p><button className={styles.primary} onClick={()=>setRetry(n=>n+1)}>{tr("Try again")}</button></div>:!rows?<div className={styles.grid} aria-hidden="true">{[1,2,3].map(i=><div key={i} className={styles.skeleton}/>)}</div>:filtered.length===0?<div className={styles.empty}><h3>{tr("No matching trips.")}</h3><p>{tr("Try another region, date or batch status, or clear your search.")}</p><button className={styles.primary} onClick={clear}>{tr("Show all trips")}</button></div>:<div className={styles.grid}>{filtered.map(row=><GroupCard key={row.id} row={row} busy={busy} change={change} refreshing={refreshing}/>)}</div>}
   </section>
   <section id="my-reservations" className={styles.myReservations+(mine.length?'' : ' '+styles.reservationCompact)} aria-labelledby="my-reservations-title">
     <div className={styles.reservationHeader}><div><p className={styles.eyebrowLight}>{tr("Your plans")}</p><h2 id="my-reservations-title" ref={reservationHeading} tabIndex={-1}>{tr("My trip reservations")}</h2></div>{reservationStatus==='guest'&&<a className={styles.secondary} href="/login?returnTo=%2Fgroup-departures">{tr("Sign in")} <Icon name="arrow"/></a>}</div>
     {reservationStatus==='loading'?<p className={styles.subtle}>Checking your reservations…</p>:reservationStatus==='guest'?<p className={styles.subtle}>{tr("Sign in to see your holds and reservations. Browsing does not require an account.")}</p>:reservationStatus==='error'?<p className={styles.subtle}>{tr("Could not load your reservations. ")}<button type="button" className={styles.textButton} onClick={()=>setRetry(n=>n+1)}>{tr("Try again")}</button></p>:!mine.length?<p className={styles.subtle}>You haven&apos;t joined any demo batches yet. Start with a departure below.</p>:<div className={styles.reservationList}>{mine.map(item=><ReservationCard key={item.id} item={item} busy={reservationStatus==='ready'?busy:'refresh'} change={change} batchId={rows?.find(row=>row.slug===item.slug&&row.date===item.date)?.id}/>)}</div>}
   </section>
   <GroupWaitlist revision={retry+publicRefresh} onInventoryRefresh={()=>{setRefreshing(true);setPublicRefresh(n=>n+1)}}/>
   <section id="how-it-works" className={styles.policy} aria-labelledby="policy-title"><div><p className={styles.eyebrowLight}>{tr("Know before you go")}</p><h2 id="policy-title">{tr("Shared batches, transparent rules.")}</h2><p>{tr("These are fictional demo itineraries. No participant identities, real departures, charges or refunds are provided.")}</p><a href="/support" className={styles.textLink}>{tr("Help and support")} <Icon name="arrow"/></a></div><div className={styles.policyDetails}>
     <details><summary>{tr("When is a batch confirmed?")}</summary><p>{tr("Filling up means tentative departure. Confirmed appears only when every seat is reserved. If the batch has not filled before its listed confirmation deadline (00:00 IST at the start of that date), it is Cancelled. Completed denotes a full simulated batch past its date, not proof of a real trip.")}</p></details>
     <details><summary>{tr("How do seat holds and cancellation work?")}</summary><p>{tr("Holds expire within ten minutes or at the batch cutoff, whichever comes first. Confirm a hold in My trip reservations. Cancel while the batch is filling; after confirmation contact demo support. No real payment or refund is involved.")}</p></details>
     <details><summary>{tr("Can I join alone or with friends?")}</summary><p>{tr("Yes. Choose one or more available seats. Shared Essential tier uses scheduled group transport and fixed meetup/return; twin-share lodging applies if overnight. Participant identities and room pairing are not guaranteed. Respect fellow travelers.")}</p></details>
   <details><summary>{locale==="te"?"భద్రత, గోప్యత గురించి":"Safety and privacy"}</summary><p>{locale==="te"?"ఇది డెమో మాత్రమే. ఇతర ప్రయాణికుల గుర్తింపులు చూపబడవు; నిజమైన పాల్గొనేవారి ధృవీకరణ లేదా భద్రతకు హామీ లేదు. నిజమైన ప్రయాణం కోసం నిర్వాహకుడి వివరాలు, సమావేశ స్థలం, అవసరమైన భద్రతా ఏర్పాట్లు స్వతంత్రంగా నిర్ధారించండి.":"This is a demo. Other travelers’ identities are not displayed; participant vetting and safety are not verified. For any real trip, independently confirm the operator, meetup location and appropriate safety arrangements."}</p></details></div></section>
 </main></>
}