'use client'
import {useEffect,useRef,useState} from 'react'
import type {TourTier} from '../../../../contracts/catalog'
import {Header} from '@/components/Header'
import {money} from './tours'
import './package-checkout.css'

type Selection={package:string;tier:TourTier;meal:'included'|'self-arranged';travelers:number;date:string}
type Review={slug:string;title:string;pickup:string;tier:TourTier;tier_snapshot:Record<string,unknown>;price:number;total:number;date:string;travelers:number;revision:string;currency:'INR'}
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
 const active=useRef(false),requestKey=useRef<string|null>(null)
 const storage=review?'roam:package-checkout:'+path(selection):''
 const signIn=()=>location.replace('/login?returnTo='+encodeURIComponent(path(selection)))
 useEffect(()=>{
  const controller=new AbortController()
  fetch('/api/auth/me',{cache:'no-store',signal:controller.signal}).then(r=>{
   if(r.status===401){location.replace('/login?returnTo='+encodeURIComponent(path(initial)));return}
   setSession(r.ok?'ready':'error')
  }).catch(()=>{if(!controller.signal.aborted)setSession('error')})
  return()=>controller.abort()
 },[initial,sessionRetry])
 useEffect(()=>{
  setReview(undefined);setAttempt(undefined);setConsent(false);requestKey.current=null
  if(session!=='ready'||!dateFormat.test(selection.date)||selection.date<dayTomorrow())return
  const controller=new AbortController()
  setNotice('Loading server-reviewed price…')
  const query=new URLSearchParams({...selection,travelers:String(selection.travelers)})
  fetch(endpoint+'?'+query,{signal:controller.signal,cache:'no-store'}).then(async r=>{
   if(r.status===401){location.replace('/login?returnTo='+encodeURIComponent(path(selection)));return}
   if(!r.ok)throw Error('Package or date unavailable. Choose a future date or return to Explore.')
   const [offer]:Review[]=await r.json()
   if(!offer||offer.total!==offer.price*selection.travelers)throw Error('Price review unavailable.')
   if(!controller.signal.aborted){setReview(offer);setNotice('')}
  }).catch(e=>{if(!controller.signal.aborted)setNotice(e.message||'Could not review the package.')})
  return()=>controller.abort()
 },[selection,session,retry])
 function edit(index:number,key:keyof Person,value:string){setPeople(old=>old.map((p,i)=>i===index?{...p,[key]:value}:p));setConsent(false)}
 const validPeople=people.length===selection.travelers&&people.every(p=>!!p.name.trim()&&p.name.length<=80&&!/[\u0000-\u001f\u007f]/.test(p.name)&&/^\d{1,3}$/.test(p.age)&&Number(p.age)<=120)&&people.some(p=>Number(p.age)>=18)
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
  if(active.current||!review||!validPeople||!consent)return
  active.current=true;setBusy(true);setNotice('')
  try{
   const result=await post({action:'package-prepare',key:key(),selection,revision:review.revision})
   if(result)setAttempt(result)
  }catch(e){setNotice(e instanceof Error?e.message:'Unable to prepare demo payment.')}
  finally{active.current=false;setBusy(false)}
 }
 async function settle(scenario:'success'|'failure'|'cancel'){
  if(active.current||!attempt||attempt.state!=='pending'||(scenario==='success'&&(!validPeople||!consent)))return
  active.current=true;setBusy(true);setNotice('')
  try{
   const result=await post({action:'package-settle',id:attempt.id,scenario,...(scenario==='success'?{people:people.map(p=>({name:p.name.trim(),age:Number(p.age)}))}:{})})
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
 <label className="ri-checkout-consent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/>I understand this is a simulation, package amounts are indicative and supplier availability is not verified.</label>
 </fieldset>
 {!attempt?<button className="ri-btn ri-btn-primary w-full" type="button" disabled={busy||!review||!validPeople||!consent} onClick={()=>void prepare()}>{busy?'Preparing…':'Proceed to demo payment'}</button>:attempt.state==='pending'?<div className="ri-checkout-payment"><p className="ri-eyebrow">TEST PAYMENT ONLY</p><h2>Simulate a full payment of {money(attempt.amount)}</h2><p>Choose a test scenario. The server verifies the prepared amount and current reviewed package details before it creates exactly one demo booking.</p><button className="ri-btn ri-btn-primary w-full" disabled={busy} onClick={()=>void settle('success')}>Simulate successful payment</button><button className="ri-btn ri-btn-outline w-full" disabled={busy} onClick={()=>void settle('failure')}>Simulate failed payment</button><button className="ri-btn ri-btn-outline w-full" disabled={busy} onClick={()=>void settle('cancel')}>Cancel test payment</button></div>:<div className="ri-checkout-result" role="status"><h2>Demo payment {attempt.state}</h2><p>No booking or charge was created. You can review the offer again and retry.</p><button className="ri-btn ri-btn-primary" onClick={again}>Review and retry</button></div>}
 </>}
 {notice&&<p role="status" className="ri-checkout-notice">{notice} {!review&&selection.date&&<button className="text-brand underline" onClick={()=>setRetry(n=>n+1)}>Refresh price</button>}</p>}
 </section>
 <aside className="ri-panel ri-checkout-summary"><p className="ri-eyebrow">Order summary · server-reviewed</p><h2>{review?.title||'Selected package'}</h2><dl><div><dt>Travel style</dt><dd>{selection.tier}</dd></div><div><dt>Meals</dt><dd>{selection.meal==='included'?'Included':'Self-arranged'}</dd></div><div><dt>Travellers</dt><dd>{selection.travelers}</dd></div><div><dt>Price per person</dt><dd>{review?money(review.price):'Choose a future date'}</dd></div><div><dt>Package subtotal</dt><dd>{review?money(review.total):'—'}</dd></div></dl><div className="ri-checkout-total"><span>Full demo package payment</span><strong>{review?money(review.total):'—'}</strong></div><p className="text-sm text-muted">{selection.tier==='Essential'?'Shared group meetup.':'Private door-to-door transfer requires a separate origin quote.'} Taxes, optional services and unpriced transfers are excluded. No live inventory or operator terms are confirmed.</p><a className="text-brand underline text-sm" href={'/packages/'+selection.package}>Change package or tier</a></aside>
 </div>}
 </main></>
}


