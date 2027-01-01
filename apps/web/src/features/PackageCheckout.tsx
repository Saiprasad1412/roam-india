'use client'
import {useEffect,useRef,useState} from 'react'
import type {TourTier} from '../../../../contracts/catalog'
import {Header} from '@/components/Header'
import {money} from './tours'
import './package-checkout.css'

type Selection={package:string;tier:TourTier;meal:'included'|'self-arranged';travelers:number;date:string}
type Choice='base'|'airport'|'other'|'mahabubnagar'|'guntur'|'hyderabad'|'visakhapatnam'
type Transfer={pickup:Choice;drop:Choice}
type Leg={label:string;amount:number|null;status:string;options:{id:string;label:string}[];km?:number[];range?:number[];source?:string;distanceSource?:string}
type Review={slug:string;title:string;pickup:string;tier:TourTier;tier_snapshot:Record<string,unknown>;price:number;packageSubtotal:number;total:number|null;date:string;travelers:number;revision:string;currency:'INR';contactDefaults?:{mobile:string};transport:{pickup:Leg;drop:Leg;vehicle:{label:string;count:number;capacity:number};ready:boolean;supplement:number|null;policy:string}}
type Contact={mobile:string;pickupPoint:string;dropPoint:string;diet:string;access:string;emergencyName:string;emergencyMobile:string}
const contactBlank:Contact={mobile:'',pickupPoint:'',dropPoint:'',diet:'',access:'',emergencyName:'',emergencyMobile:''}
type Attempt={id:string;state:'pending'|'failed'|'cancelled'|'expired'|'confirmed';amount:number;booking:string|null;expires:string}
type Person={name:string;age:string}
const endpoint='/api/auth/bookings',dateFormat=/^\d{4}-\d{2}-\d{2}$/
function path(s:Selection){return '/checkout?'+new URLSearchParams({package:s.package,tier:s.tier,meal:s.meal,travelers:String(s.travelers),...(s.date?{date:s.date}:{})})}
const dayTomorrow=()=>new Date(Date.now()+330*60000+86400000).toISOString().slice(0,10)
const blank=(n:number)=>Array.from({length:n},()=>({name:'',age:''}))
export function PackageCheckout({initial}:{initial:Selection}){
 const [selection,setSelection]=useState(initial),[review,setReview]=useState<Review>(),[people,setPeople]=useState<Person[]>(blank(initial.travelers)),[attempt,setAttempt]=useState<Attempt>()
 const [session,setSession]=useState<'checking'|'ready'|'error'>('checking'),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[consent,setConsent]=useState(false)
 const [retry,setRetry]=useState(0),[sessionRetry,setSessionRetry]=useState(0)
 const [transfer,setTransfer]=useState<Transfer>({pickup:'base',drop:'base'}),[contact,setContact]=useState<Contact>(contactBlank),[accountEmail,setAccountEmail]=useState(''),[pricingBusy,setPricingBusy]=useState(false)
 const active=useRef(false),requestKey=useRef<string|null>(null)
 const storage=review?'roam:package-checkout:'+path(selection)+':'+transfer.pickup+':'+transfer.drop:''
 const signIn=()=>location.replace('/login?returnTo='+encodeURIComponent(path(selection)))
 useEffect(()=>{
  const controller=new AbortController()
  fetch('/api/auth/me',{cache:'no-store',signal:controller.signal}).then(async r=>{
   if(r.status===401){location.replace('/login?returnTo='+encodeURIComponent(path(initial)));return}
   if(!r.ok){setSession('error');return}
   const profile=await r.json();setAccountEmail(profile.email||'');setPeople(old=>old.map((v,i)=>i===0&&!v.name?{...v,name:profile.name||''}:v));setSession('ready')
  }).catch(()=>{if(!controller.signal.aborted)setSession('error')})
  return()=>controller.abort()
 },[initial,sessionRetry])
 useEffect(()=>{
  setAttempt(undefined);setConsent(false);requestKey.current=null
  if(session!=='ready'||!dateFormat.test(selection.date)||selection.date<dayTomorrow()){setReview(undefined);setPricingBusy(false);return}
  setPricingBusy(true)
  const controller=new AbortController()
  setNotice('Loading server-reviewed price…')
  const query=new URLSearchParams({...selection,travelers:String(selection.travelers)})
  const priceRequest=transfer.pickup==='base'&&transfer.drop==='base'?fetch(endpoint+'?'+query,{signal:controller.signal,cache:'no-store'}):fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},body:JSON.stringify({action:'package-price',selection,transfer}),signal:controller.signal,cache:'no-store'})
  priceRequest.then(async r=>{
   if(r.status===401){location.replace('/login?returnTo='+encodeURIComponent(path(selection)));return}
   if(!r.ok)throw Error('Package or date unavailable. Choose a future date or return to Explore.')
   const [offer]:Review[]=await r.json()
   if(!offer||offer.packageSubtotal!==offer.price*selection.travelers||(offer.total!==null&&offer.total!==offer.packageSubtotal+Number(offer.transport.supplement)))throw Error('Price review unavailable.')
   if(!controller.signal.aborted){setReview(offer);setContact(old=>({...old,mobile:old.mobile||offer.contactDefaults?.mobile||''}));setNotice('');setPricingBusy(false)}
  }).catch(e=>{if(!controller.signal.aborted){setNotice(e.message||'Could not review the package.');setReview(undefined);setPricingBusy(false)}})
  return()=>controller.abort()
 },[selection,session,retry,transfer])
 function edit(index:number,key:keyof Person,value:string){setPeople(old=>old.map((p,i)=>i===index?{...p,[key]:value}:p));setConsent(false)}
 const validPeople=people.length===selection.travelers&&people.every(p=>!!p.name.trim()&&p.name.length<=80&&!/[\u0000-\u001f\u007f]/.test(p.name)&&/^\d{1,3}$/.test(p.age)&&Number(p.age)<=120)&&people.some(p=>Number(p.age)>=18)
 const changeContact=(k:keyof Contact,value:string)=>{setContact(old=>({...old,[k]:value}));setConsent(false)}
 const validMobile=(v:string)=>/^(\+?91)?[6-9]\d{9}$/.test(v.trim())
 const validContact=validMobile(contact.mobile)&&Boolean(contact.emergencyName.trim())===Boolean(contact.emergencyMobile.trim())&&(!contact.emergencyMobile||validMobile(contact.emergencyMobile))&&(selection.tier==='Essential'||(['airport','other'].includes(transfer.pickup)||!!contact.pickupPoint.trim())&&(['airport','other'].includes(transfer.drop)||!!contact.dropPoint.trim()))
 function chooseLeg(leg:keyof Transfer,value:Choice){setTransfer(old=>({...old,[leg]:value}));setContact(old=>({...old,[leg==='pickup'?'pickupPoint':'dropPoint']:''}));setConsent(false)}
 async function post(body:object):Promise<Attempt|undefined>{
  const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},body:JSON.stringify(body),cache:'no-store'})
  if(r.status===401){signIn();return}
  if(r.status===409)throw Error('The reviewed offer changed or this request conflicts with an earlier checkout. Refresh the price before retrying.')
  if(r.status===400)throw Error('Check the traveller details and selected package.')
  if(!r.ok)throw Error('Unable to check the transaction. Retry in this tab; no duplicate booking will be created.')
  const [a]:Attempt[]=await r.json()
  if(!a)throw Error('No transaction response. Retry in this tab.')
  return a
 }
 function key(){
  if(requestKey.current)return requestKey.current
  const fresh=crypto.randomUUID()
  try{requestKey.current=sessionStorage.getItem(storage)||fresh;sessionStorage.setItem(storage,requestKey.current)}catch{requestKey.current=fresh}
  return requestKey.current
 }
 async function prepare(){
  if(active.current||!review||!review.transport.ready||pricingBusy||!validPeople||!validContact||!consent)return
  active.current=true;setBusy(true);setNotice('')
  try{
   const result=await post({action:'package-prepare',key:key(),selection,transfer,revision:review.revision})
   if(result)setAttempt(result)
  }catch(e){setNotice(e instanceof Error?e.message:'Unable to prepare demo payment.')}
  finally{active.current=false;setBusy(false)}
 }
 async function settle(scenario:'success'|'failure'|'cancel'){
  if(active.current||!attempt||attempt.state!=='pending'||(scenario==='success'&&(!validPeople||!validContact||!consent)))return
  active.current=true;setBusy(true);setNotice('')
  try{
   const result=await post({action:'package-settle',id:attempt.id,scenario,...(scenario==='success'?{people:people.map(p=>({name:p.name.trim(),age:Number(p.age)})),contact}:{})})
   if(result){setAttempt(result);if(result.state==='confirmed')setPeople(blank(selection.travelers))}
  }catch(e){setNotice(e instanceof Error?e.message:'Unable to check demo payment.')}
  finally{active.current=false;setBusy(false)}
 }
 function again(){
  if(storage)try{sessionStorage.removeItem(storage)}catch{}
  requestKey.current=null;setAttempt(undefined);setNotice('');setConsent(false);setRetry(n=>n+1)
 }
 return <><Header/><main id="main-content" tabIndex={-1} className="ri-shell ri-package-checkout py-8 lg:py-10">
 <nav className="text-sm text-muted"><a href="/packages">Explore</a> / <a href={'/packages/'+selection.package}>Package</a> / Demo checkout</nav>
 <header className="ri-page-lead"><p className="ri-eyebrow">Secure planning preview · test only</p><h1>Complete your package checkout</h1><p>Review the selected package, enter the travellers and simulate payment. No actual charge, reservation, supplier confirmation or card details.</p></header>
 <ol className="ri-checkout-steps" aria-label="Checkout steps"><li aria-current={!attempt?'step':undefined}>1. Traveller details</li><li aria-current={attempt?.state==='pending'?'step':undefined}>2. Test payment</li><li aria-current={attempt?.state==='confirmed'?'step':undefined}>3. Demo confirmation</li></ol>
 {session==='checking'&&<p role="status">Checking account…</p>}{session==='error'&&<div className="ri-panel" role="alert">Unable to check the account. <button className="ri-btn ri-btn-outline" onClick={()=>setSessionRetry(n=>n+1)}>Retry</button></div>}
 {session==='ready'&&<div className="ri-checkout-grid">
 <section className="ri-panel ri-checkout-form">
 {attempt?.state==='confirmed'?<div role="status" className="ri-checkout-result"><p className="ri-eyebrow">✓ Demo payment verified</p><h2>Demo booking confirmed</h2><p>Your simulated payment of {money(attempt.amount)} produced a local demo booking record. No funds moved and no supplier booking was made.</p><a className="ri-btn ri-btn-primary" href={'/bookings?id='+attempt.booking}>View my demo booking</a><button className="ri-btn ri-btn-outline" onClick={again}>Start a separate demo checkout</button></div>:<>
 <h2>Traveller information</h2><p className="text-muted text-sm">Required only to demonstrate the booking workflow. Use fictional names and ages. We store these details only in your successful private demo booking; no identity documents or dates of birth needed.</p>
 <fieldset disabled={busy||!!attempt} className="ri-checkout-fields">
 <label>Preferred departure date <input type="date" value={selection.date} min={dayTomorrow()} onChange={e=>{const next={...selection,date:e.target.value};setSelection(next);history.replaceState(null,'',path(next))}} required/></label>
 {people.map((p,i)=><fieldset className="ri-traveller" key={i}><legend>Traveller {i+1}</legend><label>Full name<input type="text" value={p.name} maxLength={80} autoComplete="off" onChange={e=>edit(i,'name',e.target.value)} required/></label><label>Age<input type="number" inputMode="numeric" value={p.age} min={0} max={120} step={1} onChange={e=>edit(i,'age',e.target.value)} required/></label></fieldset>)}
 <p className="text-xs text-muted">Age must be 0–120, with at least one adult in the party. All travellers use the same demo rate; no child-specific discount is assumed.</p>
  <h3 className="font-semibold text-lg">Contact and billing</h3>
 <p className="text-xs text-muted">Email is linked to your signed-in account; mobile is format-validated only. No verification SMS is sent. No billing card, home address or identity document is required.</p>
 <label>Account email<input type="email" value={accountEmail} readOnly/></label>
 <label>Mobile number (India)<input type="tel" value={contact.mobile} onChange={e=>changeContact('mobile',e.target.value)} placeholder="+91 10-digit mobile (no spaces)" maxLength={13} required/></label>
 <h3 className="font-semibold text-lg">Pickup and drop</h3>
 {review&&selection.tier==='Essential'?<p className="ri-checkout-notice">Published shared meetup: {review.transport.pickup.label}. Return: {review.transport.drop.label}. No private door pickup with Essential.</p>:review&&<>
 {(['pickup','drop'] as const).map(leg=><div key={leg} className="ri-checkout-fields"><label>{leg==='pickup'?'Pickup area':'Drop area'}<select value={transfer[leg]} onChange={e=>chooseLeg(leg,e.target.value as Choice)}>{review.transport[leg].options.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}</select></label>{!['airport','other'].includes(transfer[leg])&&<label>{leg==='pickup'?'Pickup public landmark / hotel in selected city':'Drop public landmark / hotel in selected city'}<input value={contact[leg==='pickup'?'pickupPoint':'dropPoint']} maxLength={100} autoComplete="off" onChange={e=>changeContact(leg==='pickup'?'pickupPoint':'dropPoint',e.target.value)} required placeholder="Hotel or public landmark (not home address)"/></label>}</div>)}
 {!review.transport.ready&&<p role="status" className="ri-checkout-notice">This pickup/drop requires a separate operator quote; demo payment is disabled. Choose a supported area or <a className="underline text-brand" href={'/customize?'+new URLSearchParams({package:selection.package,tier:selection.tier,start:'door',...(selection.date?{date:selection.date}:{}),travelers:String(selection.travelers),meal:selection.meal})}>request a custom transfer estimate</a>.</p>}
 </>}
 <details><summary className="font-semibold">Optional preferences and emergency contact</summary><div className="ri-checkout-fields"><label>Dietary preference<select value={contact.diet} onChange={e=>changeContact('diet',e.target.value)}><option value="">None specified</option><option value="vegetarian">Vegetarian</option><option value="vegan">Vegan</option><option value="discuss">Discuss dietary needs with operator</option></select></label><label>Accessibility preference<select value={contact.access} onChange={e=>changeContact('access',e.target.value)}><option value="">None specified</option><option value="step-free">Step-free access</option><option value="mobility-assistance">Mobility assistance</option><option value="discuss">Discuss needs with operator</option></select></label><p className="text-xs text-muted">Optional; do not enter medical diagnoses. Use fictional contacts in this preview.</p><label>Emergency contact name<input value={contact.emergencyName} maxLength={100} autoComplete="off" onChange={e=>changeContact('emergencyName',e.target.value)}/></label><label>Emergency contact mobile (India)<input type="tel" value={contact.emergencyMobile} maxLength={13} autoComplete="off" onChange={e=>changeContact('emergencyMobile',e.target.value)}/></label></div></details>
 <label className="ri-checkout-consent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/>I understand this is a simulation, package amounts are indicative and supplier availability is not verified.</label>
 </fieldset>
 {!attempt?<button className="ri-btn ri-btn-primary w-full" type="button" disabled={busy||!review||!review.transport.ready||pricingBusy||!validPeople||!validContact||!consent} onClick={()=>void prepare()}>{busy?'Preparing…':'Proceed to demo payment'}</button>:attempt.state==='pending'?<div className="ri-checkout-payment"><p className="ri-eyebrow">TEST PAYMENT ONLY</p><h2>Simulate a full payment of {money(attempt.amount)}</h2><p>Choose a test scenario. The server verifies the prepared amount and current reviewed package details before it creates exactly one demo booking.</p><button className="ri-btn ri-btn-primary w-full" disabled={busy} onClick={()=>void settle('success')}>Simulate successful payment</button><button className="ri-btn ri-btn-outline w-full" disabled={busy} onClick={()=>void settle('failure')}>Simulate failed payment</button><button className="ri-btn ri-btn-outline w-full" disabled={busy} onClick={()=>void settle('cancel')}>Cancel test payment</button></div>:<div className="ri-checkout-result" role="status"><h2>Demo payment {attempt.state}</h2><p>No booking or charge was created. You can review the offer again and retry.</p><button className="ri-btn ri-btn-primary" onClick={again}>Review and retry</button></div>}
 </>}
 {notice&&<p role="status" className="ri-checkout-notice">{notice} {!review&&selection.date&&<button className="text-brand underline" onClick={()=>setRetry(n=>n+1)}>Refresh price</button>}</p>}
 </section>
 <aside className="ri-panel ri-checkout-summary"><p className="ri-eyebrow">Order summary · server-reviewed</p><h2>{review?.title||'Selected package'}</h2><dl><div><dt>Travel style</dt><dd>{selection.tier}</dd></div><div><dt>Meals</dt><dd>{selection.meal==='included'?'Included':'Self-arranged'}</dd></div><div><dt>Travellers</dt><dd>{selection.travelers}</dd></div><div><dt>Price per person</dt><dd>{review?money(review.price):'Choose a future date'}</dd></div><div><dt>Package subtotal</dt><dd>{review?money(review.packageSubtotal):'—'}</dd></div>{review&&<><div><dt>Vehicle plan (party)</dt><dd>{review.transport.vehicle.label} · {review.transport.vehicle.count}</dd></div><div><dt>Additional pickup leg</dt><dd>{review.transport.pickup.amount===null?'Quote pending':money(review.transport.pickup.amount)}</dd></div><div><dt>Additional drop leg</dt><dd>{review.transport.drop.amount===null?'Quote pending':money(review.transport.drop.amount)}</dd></div></>}</dl><div className="ri-checkout-total"><span>Full demo package payment</span><strong>{review?.total!=null?money(review.total):'Quote pending'}</strong></div><p className="text-sm text-muted">{selection.tier==='Essential'?'Shared group meetup.':'Local city pickup/drop is included. Additional supported airport/intercity legs are priced once per vehicle, not per traveller.'} Taxes and optional services are excluded. No live inventory or operator terms are confirmed.</p>{review&&<div className="text-xs text-muted grid gap-1">{([review.transport.pickup,review.transport.drop]).filter(leg=>leg.source).map((leg,i)=><p key={i}>{leg.label}: {leg.km?.join('–')} km planning band. {leg.range&&leg.range[0]!==leg.range[1]?'Indicative '+money(leg.range[0])+'–'+money(leg.range[1])+'; upper allowance used. ':''} <a className="underline" href={leg.source} target="_blank" rel="noreferrer">Published fare benchmark</a> · <a className="underline" href={leg.distanceSource} target="_blank" rel="noreferrer">distance basis</a>.</p>)}</div>}<a className="text-brand underline text-sm" href={'/packages/'+selection.package}>Change package or tier</a></aside>
 </div>}
 </main></>
}
