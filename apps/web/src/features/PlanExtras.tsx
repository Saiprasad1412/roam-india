'use client'
import {useEffect,useState,type FormEvent} from 'react'
import {useLocale} from '@/lib/locale'
import {PublicTravelText} from './PublicTravelText'
import {deadlineRead} from '@/lib/deadlineRead'
import {money} from './tours'
import type {ServicePage,Kind} from '../../../../contracts/services'
import {servicePlanHref} from '@/lib/servicePlanPreference'
import {TripCostCalculator} from './TripCostCalculator'
import styles from './PlanExtras.module.css'

const categories={hotels:'Stays',restaurants:'Dining',transport:'Transport',guides:'Local guides'} as const
type ServiceFilters={type:Kind|'',q:string,destination:string,budget:string,page:number}
const initialFilters=(search:string):ServiceFilters=>{
 const q=new URLSearchParams(search),kind=q.get('serviceKind')||'',rawPage=Number(q.get('servicePage')),budget=q.get('serviceBudget')||''
 return {type:Object.hasOwn(categories,kind)?kind as Kind:'',q:(q.get('serviceQ')||'').slice(0,100),destination:/^[a-z0-9]+(-[a-z0-9]+)*$/.test(q.get('serviceDestination')||'')?(q.get('serviceDestination')||'').slice(0,80):'',budget:/^[1-9]\d{0,8}$/.test(budget)?budget:'',page:Number.isInteger(rawPage)&&rawPage>=1&&rawPage<=10000?rawPage:1}
}
function ServicesPanel(){
 const {locale,t}=useLocale()
 const [filters,setFilters]=useState<ServiceFilters>({type:'',q:'',destination:'',budget:'',page:1})
 const [draft,setDraft]=useState(filters),[data,setData]=useState<ServicePage|null>(null),[status,setStatus]=useState<'loading'|'ready'|'error'>('loading'),[revision,setRevision]=useState(0),[initialized,setInitialized]=useState(false)
 useEffect(()=>{const input=initialFilters(location.search);setDraft(input);setFilters(input);setInitialized(true)},[])
 useEffect(()=>{
  if(!initialized)return
  const controller=new AbortController();setStatus('loading')
  const query=new URLSearchParams({page:String(filters.page),limit:'12'})
  if(filters.type)query.set('type',filters.type)
  if(filters.q.trim())query.set('q',filters.q.trim())
  if(filters.destination)query.set('destination',filters.destination)
  if(filters.type&&filters.budget)query.set('budget',filters.budget)
  deadlineRead('/api/services?'+query,{signal:controller.signal,cache:'no-store'},async r=>{if(!r.ok)throw Error();const payload=await r.json();if(!Array.isArray(payload.items)||!Array.isArray(payload.destinations))throw Error();return payload as ServicePage}).then(payload=>{if(!controller.signal.aborted){setData(payload);setStatus('ready')}}).catch(()=>{if(!controller.signal.aborted)setStatus('error')})
  return()=>controller.abort()
 },[filters,revision,initialized])
 function submit(event:FormEvent){event.preventDefault();setFilters({...draft,page:1})}
 function category(value:Kind|''){const next={...draft,type:value,budget:'',page:1};setDraft(next);setFilters(next)}
 function reset(){const next:ServiceFilters={type:'',q:'',destination:'',budget:'',page:1};setDraft(next);setFilters(next)}
 return <div className={styles.inner} lang={locale}>
  <h3>{t('Trip services','ప్రయాణ సేవలు')}</h3><p>{t('Explore example stays, meals, vehicles and local guide rates to inform the services in your plan. These are fictional references; availability and provider prices are not confirmed.','మీ ప్రణాళిక కోసం బస, భోజనం, వాహనాలు మరియు గైడ్‌ల నమూనా ధరలను చూడండి. ఇవి కల్పిత ఉదాహరణలు; లభ్యత లేదా ధరలు నిర్ధారించబడలేదు.')}</p>
  <div className={styles.categories} role="group" aria-label="Service category"><button type="button" aria-pressed={draft.type===''} onClick={()=>category('')}>{t('All services','అన్ని సేవలు')}</button>{(Object.keys(categories) as Kind[]).map(kind=><button type="button" key={kind} aria-pressed={draft.type===kind} onClick={()=>category(kind)}><PublicTravelText text={categories[kind]}/></button>)}</div>
  <form className={styles.filters} onSubmit={submit}>
   <label>{t('Search service','సేవను వెతకండి')}<input type="search" value={draft.q} maxLength={100} onChange={e=>setDraft(old=>({...old,q:e.target.value}))} placeholder="Service or locality"/></label>
   <label>{t('Destination','గమ్యస్థానం')}<select value={draft.destination} onChange={e=>setDraft(old=>({...old,destination:e.target.value}))}><option value="">{t('All destinations','అన్ని గమ్యస్థానాలు')}</option>{draft.destination&&!data?.destinations.some(d=>d.destination===draft.destination)&&<option value={draft.destination}>{draft.destination}</option>}{data?.destinations.map(d=><option value={d.destination} key={d.destination}>{d.place}</option>)}</select></label>
   {draft.type&&<label>{t('Maximum INR per unit','యూనిట్ గరిష్ఠ ధర')}<input type="number" min={1} max={999999999} value={draft.budget} onChange={e=>setDraft(old=>({...old,budget:e.target.value}))}/></label>}
   <button className="ri-btn ri-btn-primary" type="submit">{t('Search services','సేవలను వెతకండి')}</button><button className="ri-btn ri-btn-outline" type="button" onClick={reset}>{t('Clear','తొలగించండి')}</button>
  </form>
  {status==='loading'?<p role="status">{t('Loading services…','సేవలు లోడ్ అవుతున్నాయి…')}</p>:status==='error'?<p role="alert">{t('Service catalogue is unavailable.','సేవల జాబితా అందుబాటులో లేదు.')} <button className="underline text-brand" onClick={()=>setRevision(n=>n+1)}>{t('Retry','మళ్లీ ప్రయత్నించండి')}</button></p>:data&&!data.items.length?<p role="status">{t('No services match. Try another destination or search.','సరిపోలే సేవలు లేవు. మరో గమ్యస్థానాన్ని ప్రయత్నించండి.')}</p>:data&&<>
   <p role="status">{data.items.length} {t('example services on page','నమూనా సేవలు పేజీ')} {data.page}</p>
   <ul className={styles.results}>{data.items.map(item=><li key={item.slug}><span className={styles.category}><PublicTravelText text={categories[item.kind]}/></span><h4 lang="en">{item.label}</h4><p>{item.place} · {item.locality}</p><strong>{money(item.price)} <small>/ {item.unit}</small></strong><details className={styles.serviceDetails}><summary>{t('View inclusions and exclusions','చేర్చినవి చూడండి')}</summary><p>{item.summary}</p><p><b>{t('Included:','చేర్చినవి:')}</b> {item.inclusions}</p><p><b>{t('Not included:','చేర్చనివి:')}</b> {item.exclusions}</p><a href={'/services/'+encodeURIComponent(item.slug)} target="_blank" rel="noopener noreferrer">{t('Open listing details (new tab)','సేవ వివరాలు కొత్త ట్యాబ్‌లో తెరవండి')}</a><a href={servicePlanHref(item)} target="_blank" rel="noopener noreferrer">{t('Start a separate draft with this preference','ఈ అభిరుచితో వేరే ప్రణాళిక ప్రారంభించండి')}</a></details></li>)}</ul>
   {(data.page>1||data.more)&&<nav aria-label="Service results pages" className={styles.pages}><button className="ri-btn ri-btn-outline" type="button" disabled={data.page<=1} onClick={()=>setFilters(old=>({...old,page:Math.max(1,data.page-1)}))}>{t('Previous','మునుపటి')}</button><span>{t('Page','పేజీ')} {data.page}</span><button className="ri-btn ri-btn-outline" type="button" disabled={!data.more||data.page>=10000} onClick={()=>setFilters(old=>({...old,page:data.page+1}))}>{t('Next','తదుపరి')}</button></nav>}
  </>}
 </div>
}
export function PlanExtras({initialTool}:{initialTool?:string}){
 const {t}=useLocale()
 const [servicesLoaded,setServicesLoaded]=useState(initialTool==='services'),[costLoaded,setCostLoaded]=useState(initialTool==='cost'),[servicesOpen,setServicesOpen]=useState(initialTool==='services'),[costOpen,setCostOpen]=useState(initialTool==='cost')
 return <section className={styles.tools} aria-labelledby="planning-tools-title">
  <div><p className="ri-eyebrow">{t('Optional planning tools','ఐచ్ఛిక ప్రణాళిక సాధనాలు')}</p><h2 id="planning-tools-title">{t('Make your plan complete','మీ ప్రణాళికను పూర్తి చేయండి')}</h2><p>{t('Keep your itinerary above. Use these tools only when you need more detail. They do not change or save your draft automatically.','పై ప్రయాణ ప్రణాళికను అలాగే ఉంచండి. అవసరమైనప్పుడు మాత్రమే ఈ సాధనాలను ఉపయోగించండి. ఇవి మీ ప్రణాళికను స్వయంచాలకంగా మార్చవు.')}</p></div>
  <details id="trip-services" className={styles.tool} open={servicesOpen} onToggle={e=>{setServicesOpen(e.currentTarget.open);if(e.currentTarget.open)setServicesLoaded(true)}}><summary><span><strong>{t('Trip services','ప్రయాణ సేవలు')}</strong><small>{t('Browse sample stays, meals, transport and guides','నమూనా బస, భోజనం, వాహనాలు, గైడ్‌లు')}</small></span><span className={styles.chevron} aria-hidden="true">+</span></summary>{servicesLoaded&&<ServicesPanel/>}</details>
  <details id="trip-cost" className={styles.tool} open={costOpen} onToggle={e=>{setCostOpen(e.currentTarget.open);if(e.currentTarget.open)setCostLoaded(true)}}><summary><span><strong>{t('Trip cost calculator','ప్రయాణ ఖర్చుల లెక్కింపు')}</strong><small>{t('Estimate extra costs and split the known subtotal','అదనపు ఖర్చులు, ప్రయాణికుల ఖర్చులను అంచనా వేయండి')}</small></span><span className={styles.chevron} aria-hidden="true">+</span></summary>{costLoaded&&<div className={styles.inner}><TripCostCalculator embedded/></div>}</details>
 </section>
}
