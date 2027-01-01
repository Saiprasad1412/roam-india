'use client'
import {useEffect,useRef,useState} from 'react'
import {Header} from '@/components/Header'
import {deadlineRead} from '@/lib/deadlineRead'
import {useLocale} from '@/lib/locale'
import {canAddCollectionItem,collectionPublicOptions,parseCollections,validCollectionTitle,type CollectionKind,type CollectionsReport} from './collectionsModel'
import styles from './TravelCollections.module.css'

const endpoint='/api/auth/collections'
const login='/login?returnTo=%2Fcollections'
type Action={action:'create';title:string}|{action:'rename';id:string;title:string}|{action:'add';id:string;kind:CollectionKind;value:string}|{action:'remove';id:string;target:string}|{action:'archive';id:string}
type Option={value:string;label:string}
type Feedback='created'|'renamed'|'added'|'removed'|'archived'|'conflict'|'invalid'|'access'|'unknown'|'load'|'missing'|''
export function TravelCollections(){
 const {locale,t}=useLocale()
 const [report,setReport]=useState<CollectionsReport>(),[selected,setSelected]=useState<string|null>(null),[state,setState]=useState<'loading'|'guest'|'error'|'ready'>('loading'),[retry,setRetry]=useState(0)
 const [title,setTitle]=useState(''),[rename,setRename]=useState(''),[kind,setKind]=useState<CollectionKind>('package'),[value,setValue]=useState('')
 const [choices,setChoices]=useState<{package:Option[];destination:Option[]}>({package:[],destination:[]}),[catalogue,setCatalogue]=useState<'loading'|'ready'|'error'>('loading'),[catalogueRetry,setCatalogueRetry]=useState(0)
 const [busy,setBusy]=useState(false),[feedback,setFeedback]=useState<Feedback>('')
 const lock=useRef(false),read=useRef<AbortController|null>(null)
 const collection=report?.collection
 const messages:Record<Feedback,string>={
  '':'',created:t('Collection created.','సేకరణ సృష్టించబడింది.'),renamed:t('Name updated.','పేరు మార్చబడింది.'),added:t('Item added.','ఎంపిక జోడించబడింది.'),removed:t('Item removed.','ఎంపిక తొలగించబడింది.'),archived:t('Collection archived; retained as read-only.','సేకరణ ఆర్కైవ్ చేయబడింది; చదవడానికి మాత్రమే ఉంటుంది.'),
  conflict:t('This change is no longer eligible, duplicated or exceeds a collection limit. Refresh before trying again.','ఈ మార్పు ఇప్పుడు సాధ్యం కాదు, ఇప్పటికే ఉంది లేదా పరిమితిని మించింది. మళ్లీ ప్రయత్నించే ముందు రిఫ్రెష్ చేయండి.'),
  invalid:t('Check the title or selected public item.','పేరు లేదా ఎంచుకున్న పబ్లిక్ అంశాన్ని తనిఖీ చేయండి.'),
  access:t('This collection is no longer accessible. Refresh your collections.','ఈ సేకరణ ప్రస్తుతం అందుబాటులో లేదు. మీ సేకరణలను రిఫ్రెష్ చేయండి.'),
  unknown:t('Change not confirmed. Refresh to check before retrying. No automatic retry.','మార్పు నిర్ధారణ కాలేదు. మళ్లీ ప్రయత్నించే ముందు రిఫ్రెష్ చేసి తనిఖీ చేయండి. స్వయంచాలకంగా మళ్లీ ప్రయత్నించలేదు.'),
  load:t('Could not load collections. Try again.','సేకరణలు లోడ్ కాలేదు. మళ్లీ ప్రయత్నించండి.'),
  missing:t('This collection is unavailable. Return to your collections.','ఈ సేకరణ అందుబాటులో లేదు. మీ సేకరణలకు తిరిగి వెళ్లండి.')
 }
 useEffect(()=>{
  const c=new AbortController();read.current?.abort();read.current=c;setState('loading')
  deadlineRead(endpoint+(selected?'?id='+encodeURIComponent(selected):''),{signal:c.signal,cache:'no-store',credentials:'same-origin'},async res=>{
   if(c.signal.aborted)return
   if(res.status===401||res.status===403){setReport(undefined);setState('guest');return}
   if(res.status===404){setReport(undefined);setState('error');setFeedback('missing');return}
   if(!res.ok)throw Error()
   const data=parseCollections(await res.json())
   if(!data||selected&&data.collection?.id!==selected)throw Error()
   if(!c.signal.aborted){setReport(data);setRename(data.collection?.title||'');setState('ready')}
  }).catch(()=>{if(!c.signal.aborted){setReport(undefined);setState('error');setFeedback('load')}})
  return()=>c.abort()
 },[selected,retry])
 useEffect(()=>{
  if(state!=='ready'||!collection||collection.archived)return
  const c=new AbortController();setCatalogue('loading')
  Promise.all([
   deadlineRead('/api/packages?view=cards&limit=24',{cache:'no-store',signal:c.signal},async res=>{if(!res.ok)throw Error();return collectionPublicOptions(await res.json(),'package')}),
   deadlineRead('/api/destinations?limit=24',{cache:'no-store',signal:c.signal},async res=>{if(!res.ok)throw Error();return collectionPublicOptions(await res.json(),'destination')})
  ]).then(([packages,destinations])=>{if(!c.signal.aborted){setChoices({package:packages,destination:destinations});setCatalogue('ready')}}).catch(()=>{if(!c.signal.aborted)setCatalogue('error')})
  return()=>c.abort()
 },[state,collection?.id,collection?.archived,catalogueRetry])
 function select(id:string|null){if(busy)return;setValue('');setFeedback('');setState('loading');setSelected(id);if(id===selected)setRetry(n=>n+1)}
 const refresh=()=>select(selected)
 async function mutate(action:Action){
  if(lock.current||state!=='ready')return
  lock.current=true;setBusy(true);setFeedback('');read.current?.abort()
  try{
   const res=await fetch(endpoint,{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},body:JSON.stringify(action),signal:AbortSignal.timeout(12000)})
   if(res.status===401){location.assign(login);return}
   if(res.status===403||res.status===404){setReport(undefined);setState('error');setFeedback('access');return}
   if(res.status===409){setFeedback('conflict');return}
   if(res.status===400){setFeedback('invalid');return}
   if(!res.ok)throw Error()
   const data=parseCollections(await res.json())
   if(!data)throw Error()
   setReport(data);setRename(data.collection?.title||'')
   const result={create:'created',rename:'renamed',add:'added',remove:'removed',archive:'archived'} as const
   setFeedback(result[action.action])
   if(action.action==='create'){setTitle('');if(data.collection)setSelected(data.collection.id)}
   if(action.action==='add')setValue('')
  }catch{setFeedback('unknown')}finally{lock.current=false;setBusy(false)}
 }
 const feedbackError=['conflict','invalid','access','unknown','load','missing'].includes(feedback)
 const typeLabel=(type:CollectionKind)=>type==='package'?t('Tour package','టూర్ ప్యాకేజీ'):t('Destination','గమ్యస్థానం')
 const validAdd=!!collection&&catalogue==='ready'&&canAddCollectionItem(collection,kind,value,choices[kind])
 return <><Header/><main lang={locale} id="main-content" tabIndex={-1} className={styles.shell}>
  <nav aria-label={t('Breadcrumb','మీరు ఉన్న చోటు')} className={styles.crumb}><a href="/account">{t('Account','నా ఖాతా')}</a> / {t('Travel collections','ప్రయాణ సేకరణలు')}</nav>
  <section className={styles.hero}><p className="ri-eyebrow">{t('A place for every travel idea','ప్రతి ప్రయాణ ఆలోచనకు ఒక చోటు')}</p><h1>{t('Your travel collections','మీ ప్రయాణ సేకరణలు')}</h1><p>{t('Organize public destinations and published packages into separate, private collections for different trip ideas. This is separate from your wishlist.','వేర్వేరు ప్రయాణ ఆలోచనల కోసం పబ్లిక్ గమ్యస్థానాలు, ప్రచురించిన ప్యాకేజీలను ప్రత్యేక ప్రైవేట్ సేకరణలుగా ఏర్పాటు చేసుకోండి. ఇది మీ విష్‌లిస్ట్‌కు వేరు.')}</p><p className={styles.caveat}>{t('No booking, payment, private notes, addresses or sharing. Collections are visible only to your account.','బుకింగ్, చెల్లింపు, వ్యక్తిగత నోట్స్, చిరునామాలు లేదా షేరింగ్ లేవు. సేకరణలు మీ ఖాతాకు మాత్రమే కనిపిస్తాయి.')}</p>{locale==='te'&&<p className={styles.caveat}>కేటలాగ్ పేర్లు ప్రస్తుతం ఇంగ్లీష్‌లో ఉన్నాయి.</p>}</section>
  {state==='loading'&&<p role="status" className={styles.panel}>{t('Loading your collections.','మీ సేకరణలు లోడ్ అవుతున్నాయి.')}</p>}
  {state==='guest'&&<section className={styles.panel}><h2>{t('Sign in to save collections','సేకరణలను సేవ్ చేయడానికి సైన్ ఇన్ చేయండి')}</h2><p>{t('Your private collections stay in your account. Browsing the public catalogue does not require sign-in.','మీ ప్రైవేట్ సేకరణలు మీ ఖాతాలో ఉంటాయి. పబ్లిక్ కేటలాగ్ చూడడానికి సైన్ ఇన్ అవసరం లేదు.')}</p><a className="ri-btn ri-btn-primary" href={login}>{t('Sign in','సైన్ ఇన్')}</a></section>}
  {state==='error'&&<section className={styles.panel} role="alert"><h2>{t('Collections unavailable','సేకరణలు అందుబాటులో లేవు')}</h2><p>{messages[feedback]}</p><button className="ri-btn ri-btn-outline" type="button" onClick={refresh}>{t('Retry','మళ్లీ ప్రయత్నించండి')}</button> <button className="ri-btn ri-btn-outline" type="button" onClick={()=>select(null)}>{t('My collections','నా సేకరణలు')}</button></section>}
  {state==='ready'&&report&&<>
   {feedback&&<div role={feedbackError?'alert':'status'} className={feedbackError?styles.error:styles.notice}>{messages[feedback]} {feedbackError&&<button className={styles.text} type="button" disabled={busy} onClick={refresh}>{t('Refresh','రిఫ్రెష్ చేయండి')}</button>}</div>}
   <div className={styles.layout}><aside className={styles.panel}><header className={styles.header}><div><h2>{t('My collections','నా సేకరణలు')}</h2><p>{report.collections.length}/12 {t('lifetime collections','మొత్తం సేకరణలు')}</p></div><button type="button" className={styles.text} disabled={busy} onClick={refresh}>{t('Refresh','రిఫ్రెష్ చేయండి')}</button></header>
    {!report.collections.length?<p>{t('No collections yet. Create one below.','ఇంకా సేకరణలు లేవు. కింద ఒకటి సృష్టించండి.')}</p>:<ul className={styles.list}>{report.collections.map(item=><li key={item.id}><button type="button" aria-current={collection?.id===item.id?'true':undefined} disabled={busy} onClick={()=>select(item.id)}><strong>{item.title}</strong><span>{item.itemCount} {t('items','ఎంపికలు')}{item.archived?' • '+t('Archived','ఆర్కైవ్'):''}</span></button></li>)}</ul>}
    <form className={styles.form} onSubmit={e=>{e.preventDefault();if(validCollectionTitle(title)&&report.collections.length<12)void mutate({action:'create',title:title.trim()})}}><h3>{t('Create a collection','సేకరణ సృష్టించండి')}</h3><label>{t('Collection name','సేకరణ పేరు')}<input value={title} maxLength={60} onChange={e=>setTitle(e.target.value)} required placeholder={t('e.g. Coastal weekend','ఉదా: సముద్రతీర వారాంతం')}/></label><small>{t('Use a simple trip name. Do not include private details.','సాధారణ ప్రయాణ పేరు వాడండి. వ్యక్తిగత వివరాలు నమోదు చేయవద్దు.')}</small><button className="ri-btn ri-btn-primary" disabled={busy||!validCollectionTitle(title)||report.collections.length>=12}>{t('Create collection','సేకరణ సృష్టించండి')}</button></form>
    <a className={styles.text} href="/wishlist">{t('Open wishlist','విష్‌లిస్ట్ చూడండి')}</a>
   </aside>
   <div className={styles.main}>{!collection?<section className={styles.panel}><h2>{t('Choose a collection','సేకరణ ఎంచుకోండి')}</h2><p>{t('Create or open a collection, then add published packages and destinations.','సేకరణ సృష్టించండి లేదా తెరవండి. తర్వాత ప్రచురించిన ప్యాకేజీలు, గమ్యస్థానాలను జోడించండి.')}</p></section>:<>
    <section className={styles.panel}><header className={styles.header}><div><p className="ri-eyebrow">{collection.archived?t('Archived • read-only','ఆర్కైవ్ • చదవడానికి మాత్రమే'):t('Your private collection','మీ ప్రైవేట్ సేకరణ')}</p><h2>{collection.title}</h2><p>{collection.itemCount}/24 {t('items','ఎంపికలు')}</p></div></header>{!collection.archived&&<form className={styles.rowForm} onSubmit={e=>{e.preventDefault();if(validCollectionTitle(rename)&&rename.trim()!==collection.title)void mutate({action:'rename',id:collection.id,title:rename.trim()})}}><label>{t('Rename collection','సేకరణ పేరు మార్చండి')}<input maxLength={60} value={rename} onChange={e=>setRename(e.target.value)} required/></label><button className="ri-btn ri-btn-outline" disabled={busy||!validCollectionTitle(rename)||rename.trim()===collection.title}>{t('Save name','పేరు సేవ్ చేయండి')}</button></form>}</section>
    <section className={styles.panel}><h2>{t('Saved travel ideas','సేవ్ చేసిన ప్రయాణ ఆలోచనలు')}</h2>{!collection.archived&&<form className={styles.addForm} onSubmit={e=>{e.preventDefault();if(validAdd)void mutate({action:'add',id:collection.id,kind,value})}}><label>{t('Item type','ఎంపిక రకం')}<select value={kind} onChange={e=>{setKind(e.target.value as CollectionKind);setValue('')}}><option value="package">{typeLabel('package')}</option><option value="destination">{typeLabel('destination')}</option></select></label><label>{t('Published item','ప్రచురించిన ఎంపిక')}<select value={value} disabled={catalogue!=='ready'} onChange={e=>setValue(e.target.value)}><option value="">{t('Choose an item','ఒక ఎంపిక ఎంచుకోండి')}</option>{choices[kind].map(item=><option key={item.value} value={item.value} lang="en">{item.label}</option>)}</select></label><button className="ri-btn ri-btn-primary" disabled={busy||!validAdd}>{t('Add item','ఎంపిక జోడించండి')}</button>{catalogue==='error'&&<p role="alert">{t('Catalogue unavailable.','కేటలాగ్ అందుబాటులో లేదు.')} <button className={styles.text} type="button" onClick={()=>setCatalogueRetry(n=>n+1)}>{t('Retry options','ఎంపికలు మళ్లీ లోడ్ చేయండి')}</button></p>}</form>}
     {!collection.items.length?<p>{t('No saved items yet.','ఇంకా ఎంపికలు సేవ్ చేయలేదు.')}</p>:<ul className={styles.items}>{collection.items.map(item=><li key={item.id}><div><span className={styles.badge}>{typeLabel(item.kind)}</span><h3 lang="en">{item.label}</h3>{!item.available&&<p>{t('No longer published','ప్రస్తుతం ప్రచురించబడలేదు')}</p>}</div><div className={styles.actions}>{item.available&&<a href={(item.kind==='package'?'/packages/':'/destinations/')+item.value} className="ri-btn ri-btn-outline">{t('View details','వివరాలు చూడండి')}</a>}{!collection.archived&&<button type="button" className={styles.text} disabled={busy} onClick={()=>void mutate({action:'remove',id:collection.id,target:item.id})}>{t('Remove','తొలగించండి')}</button>}</div></li>)}</ul>}</section>
    {!collection.archived&&<section className={styles.panel}><h2>{t('Archive collection','సేకరణ ఆర్కైవ్ చేయండి')}</h2><p>{t('Archiving permanently closes this collection for editing. Your saved ideas remain read-only.','ఆర్కైవ్ చేసిన తర్వాత ఈ సేకరణను మార్చలేరు. మీ ఎంపికలు చదవడానికి మాత్రమే ఉంటాయి.')}</p><button type="button" className="ri-btn ri-btn-outline mt-3" disabled={busy} onClick={()=>{if(window.confirm(t('Permanently archive this collection? It will become read-only.','ఈ సేకరణను శాశ్వతంగా ఆర్కైవ్ చేయాలా? తర్వాత మార్చలేరు.')))void mutate({action:'archive',id:collection.id})}}>{t('Archive collection','సేకరణ ఆర్కైవ్ చేయండి')}</button></section>}
   </>}</div></div>
  </>}
 </main></>
}
