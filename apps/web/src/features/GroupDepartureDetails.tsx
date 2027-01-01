'use client'
import {useLocale} from '@/lib/locale'
import {publicTravelLabel} from './travelPublicLocale'
import {deadlineRead} from '@/lib/deadlineRead'
import {useEffect,useMemo,useRef,useState} from 'react'
import {Header} from '@/components/Header'
import {TravelPhoto} from '@/components/TravelPhoto'
import type {Tour} from '../../../../contracts/catalog'
import {money} from './tours'
import {TierDetailedPlan} from './TierDetailedPlan'
import {experienceSummary} from './routeHighlights'
import {type Group,type Reservation,type Action,Icon,StateBadge,AvailabilityBadge,SeatInventory,ReservationCard,dateLabel,soloAdvance} from './GroupDepartures'
import styles from './GroupDeparturesEditorial.module.css'
import {groupAvailability,availabilityCheckedLabel} from './groupAvailability'
import {GroupWaitlist} from './GroupWaitlistPanel'
import {waitlistOpportunity} from './groupWaitlist'

export function GroupDepartureDetails({initial,tour}:{initial:Group;tour:Tour}){
 const {locale}=useLocale(),tr=(value:string)=>publicTravelLabel(locale,value)
 const [group,setGroup]=useState(initial),[retry,setRetry]=useState(0),[busy,setBusy]=useState(''),[notice,setNotice]=useState(''),[reservations,setReservations]=useState<Reservation[]>([])
 const [catalogue,setCatalogue]=useState<'loading'|'ready'|'unavailable'|'error'>('ready')
 const [lastChecked,setLastChecked]=useState<number|null>(null),[publicRefresh,setPublicRefresh]=useState(0)
 const [auth,setAuth]=useState<'loading'|'guest'|'ready'|'error'>('loading')
 const keys=useRef(new Map<string,string>()),reservationHeading=useRef<HTMLHeadingElement>(null),focusReservation=useRef(false)
 const advance=soloAdvance(group.price)
 const availability=groupAvailability(group)
 const eligible=availability.canHold&&catalogue==='ready'
 const returnTo='/group-departures/'+group.id
 const selected=useMemo(()=>reservations.filter(item=>item.slug===group.slug&&item.date===group.date),[reservations,group.slug,group.date])
 const activeReservation=selected.some(item=>['Held','Reserved'].includes(item.reservation))
 const offer=tour.tiers?.Essential
 const batchTour:Tour=useMemo(()=>({...tour,price:group.price,price_basis:group.price_basis,tiers:offer?{Essential:{...offer,price:group.price}}:tour.tiers}),[tour,group.price,group.price_basis,offer])
 useEffect(()=>{
   const c=new AbortController();setCatalogue('loading')
   deadlineRead('/api/group-departures/'+initial.id,{signal:c.signal,cache:'no-store'},async r=>{
    if(c.signal.aborted)return
    if(r.status===404){setCatalogue('unavailable');return}
    if(!r.ok)throw Error()
    const data=await r.json()
    if(data.id!==initial.id||data.slug!==initial.slug)throw Error()
    if(!c.signal.aborted){setGroup(data);setLastChecked(Date.now());setCatalogue('ready')}
   }).catch(()=>{if(!c.signal.aborted)setCatalogue('error')})
   return()=>c.abort()
 },[initial.id,initial.slug,retry,publicRefresh])
 useEffect(()=>{
   const c=new AbortController();setAuth('loading')
   deadlineRead('/api/auth/group-reservations',{signal:c.signal,cache:'no-store'},async r=>{
     if(c.signal.aborted)return
     if(r.status===401||r.status===403){setReservations([]);setAuth('guest');return}
     if(!r.ok)throw Error()
     const data=await r.json();if(!Array.isArray(data))throw Error()
     if(!c.signal.aborted){setReservations(data);setAuth('ready')}
   }).catch(()=>{if(!c.signal.aborted){setReservations([]);setAuth('error')}})
   return()=>c.abort()
 },[retry])
 useEffect(()=>{if(selected.length&&focusReservation.current){focusReservation.current=false;reservationHeading.current?.focus();reservationHeading.current?.scrollIntoView({block:'start'})}},[selected])
 async function change(action:Action,id:string,seats?:number){
   if(busy||catalogue!=='ready')return
   setBusy(id);setNotice('');const tag=id+':'+seats,key=keys.current.get(tag)||crypto.randomUUID();keys.current.set(tag,key)
   try{
    const response=await fetch('/api/auth/group-reservations',{method:'POST',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},body:JSON.stringify(action==='hold'?{action,id,seats,key}:{action,id})})
    if(response.status===401){location.assign('/login?returnTo='+encodeURIComponent(returnTo));return}
    if(response.status===409||response.status===404){setNotice('This batch or hold has changed. Inventory is being refreshed.');setCatalogue('loading');setRetry(n=>n+1);return}
    if(!response.ok)throw Error()
    keys.current.delete(tag)
    if(action==='hold')focusReservation.current=true
    setNotice(action==='hold'?'One seat held for up to 10 minutes. Complete the test advance checkout below.':action==='pay_success'?'Test advance recorded. Batch confirms when every seat is reserved.':action==='pay_failure'?'Test payment failed; seat released.':'Demo reservation cancelled.')
    setCatalogue('loading');setRetry(n=>n+1)
   }catch{setNotice('Change not confirmed. Check your reservations before retrying.');setCatalogue('loading');setRetry(n=>n+1)}finally{setBusy('')}
 }
 const authLink='/login?returnTo='+encodeURIComponent(returnTo)
 return <><Header/><main id="main-content" tabIndex={-1} className={styles.shell} lang={locale}>
  <nav aria-label="Breadcrumb" className={styles.detailBreadcrumb}><a href="/group-departures">{locale==="te"?"సోలో ట్రిప్స్":"Solo Trips"}</a><Icon name="arrow"/><span>Departure details</span></nav>
  <header className={styles.detailIntro}><div><p className={styles.eyebrowLight}>{group.region} · Essential shared batch</p><h1>{group.title}</h1><p>{group.days} {group.days===1?'day':'days'}{group.days>1?' · '+(group.days-1)+' nights':''} · {dateLabel(group.date)} · Fixed group route</p></div><div className={styles.detailBadges}><AvailabilityBadge row={group}/><StateBadge state={group.state}/></div></header>
  <figure className={styles.detailVisual}>
   <div className={styles.detailHero}><TravelPhoto region={group.region} destination={group.destination} imageKey={tour.image_key??undefined} hero sizes="(max-width:760px) 100vw, 82vw"/></div>
   <figcaption>Destination photograph · illustrative scene</figcaption>
  </figure>
  <section className={styles.routeOverview} aria-labelledby="batch-route-heading">
   <div><p className={styles.eyebrowLight}>The journey</p><h2 id="batch-route-heading">Explore the route, together.</h2><p>Travel with a shared batch. Places are visited in the published itinerary order.</p></div>
   <ol aria-label="Published destination route">{(group.route_stops.length?group.route_stops:[group.pickup,group.end_city]).map((stop,index)=><li key={stop+'-'+index}><span aria-hidden="true">{index+1}</span>{stop}</li>)}</ol>
  </section>
  {notice&&<div className={styles.notice} role="status"><Icon name="info"/>{tr(notice)}</div>}
  {catalogue==='unavailable'||catalogue==='error'?<div className={styles.empty} role="alert"><h3>{catalogue==='unavailable'?'Departure no longer available':'Unable to refresh the departure'}</h3><p>{catalogue==='unavailable'?'The batch may have been withdrawn. Browse current departures.':'Displayed information is the last loaded result. No changes can be made until refreshed.'}</p><button className={styles.secondary} onClick={()=>setRetry(n=>n+1)}>{tr("Refresh")}</button> <a className={styles.primary} href="/group-departures">{tr("Browse departures")}</a></div>:catalogue==='loading'&&<p role="status" className={styles.subtle}>Checking current demo seat inventory…</p>}
  {locale==="te"&&<p lang="te" className="text-sm text-muted">{tr("English catalogue details and names remain unchanged.")}</p>}<div className={styles.detailLayout}>
   <div className={styles.detailMain}>
    <section className={styles.detailPanel}><p className={styles.eyebrowLight}>{tr("This exact departure")}</p><h2>{tr("Know your batch.")}</h2><div className={styles.detailFacts}>
     <div><Icon name="date"/><span>{tr("Departure")}</span><strong>{dateLabel(group.date)}</strong><small>{group.state==='Filling up'?'Tentative until batch fills':'Demo batch '+group.state.toLowerCase()}</small></div>
     <div><Icon name="clock"/><span>{tr("Confirmation cutoff")}</span><strong>{dateLabel(group.confirmation_deadline)}</strong><small>00:00 IST, start of the listed date</small></div>
     <div><Icon name="pin"/><span>{tr("Common meetup")}</span><strong>{group.pickup}</strong><small>{tr("Fixed shared pickup")}</small></div>
     <div><Icon name="route"/><span>{tr("Return point")}</span><strong>{group.end_city}</strong><small>{tr("Independent onward travel")}</small></div>
    </div><div className={styles.operationalBadge}><AvailabilityBadge row={group}/><StateBadge state={group.state}/></div><SeatInventory row={group}/><p className={styles.batchNote}>{group.state==='Filling up'?(locale==='te'?group.capacity+' '+"\u0c38\u0c40\u0c1f\u0c4d\u0c32\u0c41 \u0c2a\u0c47\u0c30\u0c4d\u0c15\u0c4a\u0c28\u0c4d\u0c28 \u0c17\u0c21\u0c41\u0c35\u0c41\u0c32\u0c4b\u0c2a\u0c41 \u0c30\u0c3f\u0c1c\u0c30\u0c4d\u0c35\u0c4d \u0c05\u0c2f\u0c3f\u0c28\u0c2a\u0c4d\u0c2a\u0c41\u0c21\u0c47 \u0c2c\u0c4d\u0c2f\u0c3e\u0c1a\u0c4d \u0c28\u0c3f\u0c30\u0c4d\u0c27\u0c3e\u0c30\u0c3f\u0c02\u0c1a\u0c2c\u0c21\u0c41\u0c24\u0c41\u0c02\u0c26\u0c3f. \u0c39\u0c4b\u0c32\u0c4d\u0c21\u0c4d\u200c\u0c32\u0c41 \u0c30\u0c3f\u0c1c\u0c30\u0c4d\u0c35\u0c47\u0c37\u0c28\u0c4d\u200c\u0c17\u0c3e \u0c32\u0c46\u0c15\u0c4d\u0c15\u0c3f\u0c02\u0c1a\u0c2c\u0c21\u0c35\u0c41.":'Departure confirms only when all '+group.capacity+' seats are reserved by the listed cutoff. Held seats do not count as reserved.'):group.state==='Confirmed'?'All seats reserved. This is a confirmed fictional batch, not a travel booking.':group.state==='Cancelled'?'The batch was cancelled before it filled. No new reservations.':'This simulated batch is closed; this is not proof of real travel.'}</p></section>
    <section className={styles.experiencePanel} aria-labelledby="trip-experience">
     <p className={styles.eyebrowLight}>{tr("Your shared Essential experience")}</p><h2 id="trip-experience">Everything for your shared journey.</h2>
     <div className={styles.experienceGrid}>
      <article><span className={styles.experienceIcon}><Icon name="users"/></span><div><h3>{tr("Stay")}</h3><p lang="en">{offer?.stay||group.stay}</p><small>{group.days>1?'Twin-share where overnight; exact property and pairing not contracted.':'No overnight room; see the day plan.'}</small></div></article>
      <article><span className={styles.experienceIcon}><Icon name="check"/></span><div><h3>{tr("Meals")}</h3><p>Breakfast, lunch and dinner included in the demo Essential plan.</p><small lang="en">{offer?.plan_details?.dining||offer?.meals||tour.meals}</small></div></article>
      <article><span className={styles.experienceIcon}><Icon name="route"/></span><div><h3>{tr("Transport")}</h3><p lang="en">{offer?.transport||tour.transport}</p><small>Shared group vehicle, common pickup and return. Travel to the meetup is independent.</small></div></article>
      <article><span className={styles.experienceIcon}><Icon name="clock"/></span><div><h3>Day and night travel</h3><p lang="en">{offer?.pace||'Fixed itinerary and agreed group schedule'}</p><small>Overnight stops and transfers are listed by day below. Night driving, exact departure times and vehicles are not guaranteed; confirm before actual travel.</small></div></article>
      <article><span className={styles.experienceIcon}><Icon name="pin"/></span><div><h3>Sightseeing</h3><p lang="en">{experienceSummary(tour,"Essential")}</p><small>Refer to the named daily activities and exclusions in the itinerary.</small></div></article>
      <article><span className={styles.experienceIcon}><Icon name="info"/></span><div><h3>Meetup and return</h3><p lang="en">{group.pickup} → {group.end_city}</p><small>Published meeting city and return city. A precise address or time is not confirmed.</small></div></article>
     </div>
     <p className={styles.experienceDisclosure}>Each traveller reserves independently from their own account. Participant identities, exact room pairing, properties, operators and real departure fulfillment are not guaranteed.</p>
    </section>
    <section className={styles.detailItinerary}><p className={styles.eyebrowLight}>{tr("The published itinerary")}</p><h2>{tr("Day-by-day route")}</h2><div lang="en"><TierDetailedPlan tour={batchTour} tier="Essential"/></div></section>
    <section id="batch-reservations" className={styles.myReservations} aria-labelledby="batch-reservations-heading"><div className={styles.reservationHeader}><div><p className={styles.eyebrowLight}>{tr("For this departure only")}</p><h2 id="batch-reservations-heading" ref={reservationHeading} tabIndex={-1}>{tr("My trip reservations")}</h2></div>{auth==='guest'&&<a href={authLink} className={styles.secondary}>{tr("Sign in")} <Icon name="arrow"/></a>}</div>
     {auth==='loading'?<p className={styles.subtle}>Checking your reservations…</p>:auth==='guest'?<p className={styles.subtle}>{tr("Sign in to view holds or reservations for this exact batch.")}</p>:auth==='error'?<p className={styles.subtle}>Could not load reservations. <button className={styles.textButton} onClick={()=>setRetry(n=>n+1)}>{tr("Retry")}</button></p>:selected.length?<div className={styles.reservationList}>{selected.map(item=><ReservationCard key={item.id} item={item} busy={catalogue==='ready'?busy:'refresh'} change={change} batchId={group.id}/>)}</div>:<p className={styles.subtle}>{tr("No current reservation for this batch. Hold one seat to start.")}</p>}
    </section>
    <GroupWaitlist group={group} alreadyReserved={auth==='ready'&&selected.some(item=>['Held','Reserved'].includes(item.reservation))} current={catalogue==='ready'&&lastChecked!==null&&auth!=='loading'&&auth!=='error'} revision={retry+publicRefresh} onInventoryRefresh={()=>{setCatalogue('loading');setPublicRefresh(n=>n+1)}}/>
    <section className={styles.detailPanel}><p className={styles.eyebrowLight}>{tr("Read before joining")}</p><h2>{tr("Group rules & cancellation")}</h2><div className={styles.policyDetails}>
      <details open><summary>{tr("When does a batch confirm?")}</summary><p>{tr("Only after every seat is reserved before the cutoff (00:00 IST on the listed date). Holds expire within ten minutes or at the cutoff, whichever is sooner. A reserved seat is not proof of actual travel; these are fictional demo batches.")}</p></details>
      <details><summary>{tr("Can I cancel my reservation?")}</summary><p>{tr("You can cancel a hold or reservation while this batch is filling. Once confirmed or completed, contact demo support. If the batch misses its confirmation cutoff it is cancelled. There is no actual charge, payment or refund.")}</p></details>
      <details><summary>{tr("Solo and shared room arrangements")}</summary><p>{tr("Each account can reserve one seat only. Modelled lodging is twin-share if overnight. Room pairing, roommate identity, providers, admission and actual trip fulfillment are not guaranteed. Respect fellow travellers.")}</p></details>
    </div><a href="/support" className={styles.textLink}>{tr("Help and support")} <Icon name="arrow"/></a></section>
   </div>
   <aside className={styles.detailAside} aria-label="Join this trip">
    <p className={styles.eyebrowLight}>Join this exact trip</p><div className={styles.detailBadges}><AvailabilityBadge row={group}/><StateBadge state={group.state}/></div>
    <div className={styles.detailRate}><strong>{money(group.price)}</strong><span> / person</span></div><p className={styles.subtle}>Indicative demo batch rate. Taxes, independent travel to meetup and unlisted items excluded.</p>
    <div className={styles.asideDate}><Icon name="date"/><div><strong>{dateLabel(group.date)}</strong><small>Cutoff: {dateLabel(group.confirmation_deadline)}, 00:00 IST</small></div></div>
    <SeatInventory row={group}/><div className={styles.detailCheck}><span>{lastChecked?'Last checked: '+availabilityCheckedLabel(lastChecked):'Availability not yet checked'}{catalogue==='loading'&&lastChecked?' (refreshing)':catalogue!=='ready'&&lastChecked?' (last loaded result)':''}</span><button type="button" className={styles.textButton} disabled={catalogue==='loading'} onClick={()=>{setCatalogue('loading');setPublicRefresh(n=>n+1)}}>{tr("Refresh availability")}</button></div>
    <div className={styles.detailJoin}><div className={styles.totalLine}><span>One seat · trip total</span><strong>{money(group.price)}</strong></div><div className={styles.totalLine}><span>Test advance due now</span><strong>{money(advance)}</strong></div><div className={styles.totalLine}><span>Remaining demo balance</span><strong>{money(group.price-advance)}</strong></div><p className={styles.subtle}>Draft demo balance deadline: {dateLabel(group.confirmation_deadline)}, 00:00 IST. No real payment or refund; final commercial policy is unconfirmed.</p>
    {activeReservation?<a href="#batch-reservations" className={styles.primary}>View your seat / checkout <Icon name="arrow"/></a>:eligible?<button type="button" disabled={!!busy||auth==='loading'||auth==='error'} onClick={()=>{if(auth==='guest'){location.assign(authLink);return}void change('hold',group.id,1)}} className={styles.primary}>{busy===group.id?'Holding.':auth==='guest'?'Sign in to hold one seat':'Hold one seat'}<Icon name="arrow"/></button>:<div className={styles.closed}>{catalogue==='loading'?'Refreshing current inventory.':catalogue!=='ready'?'Unavailable until refreshed':availability.availability==='Temporarily unavailable'?'Seats temporarily held; check again later':availability.availability+'; reservations closed'}</div>}
    <p className={styles.subtle}>One seat per account per batch. Hold expires in up to 10 minutes; successful simulated payment is required to reserve. A failed or cancelled checkout releases the seat.</p></div>
    {catalogue==='ready'&&lastChecked!==null&&waitlistOpportunity(group)&&!activeReservation&&<a href="#waitlist" className={styles.secondary}>Notify me about next trip <Icon name="arrow"/></a>}
    <a href="#batch-reservations" className={styles.secondary}>{tr("My trip reservations")} <Icon name="arrow"/></a>
    <p className={styles.asideNotice}><Icon name="info"/> Fictional planning preview. Dates, prices and seat counts are demo data; no real-world departure is guaranteed.</p>
   </aside>
  </div>
 </main></>
}

