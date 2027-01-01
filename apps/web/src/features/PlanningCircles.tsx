'use client'
import {useEffect,useRef,useState} from 'react'
import {Header} from '@/components/Header'
import {useLocale} from '@/lib/locale'
import {circleText} from './circleLocale'
import {deadlineRead} from '@/lib/deadlineRead'
import {circleDateBounds,circlePermissions,circleSlug,circleUUID,parseCircleReport,validCircleCode,validCircleDate,validCircleTitle,type CircleKind,type CircleReport} from './planningCircle'
import styles from './PlanningCircles.module.css'

const endpoint='/api/auth/planning-circles'
type Action={action:'create';title:string}|{action:'redeem';code:string}|{action:'invite'|'leave'|'archive';id:string}|{action:'revoke-invite'|'remove-member'|'remove-option';id:string;target:string}|{action:'vote';id:string;target:string;approved:boolean}|{action:'add-option';id:string;kind:CircleKind;value:string}
type PublicOption={value:string;label:string}
const formatDate=(value:string)=>new Date(value).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'})+' IST'
const login='/login?returnTo=%2Fcollaborate'
const optionTitle:Record<CircleKind,string>={destination:'Destination',package:'Tour package',date:'Possible start date'}
function publicRows(raw:unknown,kind:'destination'|'package'):PublicOption[]{
 if(!raw||typeof raw!=='object'||!('items' in raw)||!Array.isArray(raw.items))throw Error()
 return raw.items.flatMap(item=>{
  const label=kind==='destination'?item?.place:item?.title
  return circleSlug(item?.slug)&&typeof label==='string'&&label.length>0&&label.length<=200?[{value:item.slug,label}]:[]
 })
}

export function PlanningCircles(){
 const {locale,t}=useLocale(),tr=(label:string)=>circleText(locale,label)
 const [report,setReport]=useState<CircleReport>(),[selected,setSelected]=useState<string|null>(null),[state,setState]=useState<'loading'|'ready'|'guest'|'error'>('loading'),[retry,setRetry]=useState(0)
 const [title,setTitle]=useState(''),[code,setCode]=useState(''),[invite,setInvite]=useState(''),[notice,setNotice]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 const [kind,setKind]=useState<CircleKind>('destination'),[value,setValue]=useState(''),[choices,setChoices]=useState<{destination:PublicOption[];package:PublicOption[]}>({destination:[],package:[]}),[catalogue,setCatalogue]=useState<'loading'|'ready'|'error'>('loading'),[catalogueRetry,setCatalogueRetry]=useState(0)
 const writeLock=useRef(false),activeRead=useRef<AbortController|null>(null),boardHeading=useRef<HTMLHeadingElement>(null),inviteField=useRef<HTMLInputElement>(null)
 const board=report?.board,permissions=board?circlePermissions(board):null
 useEffect(()=>{
  const c=new AbortController();activeRead.current?.abort();activeRead.current=c;setState('loading');setError('');setInvite('')
  deadlineRead(endpoint+(selected?'?id='+encodeURIComponent(selected):''),{signal:c.signal,cache:'no-store',credentials:'same-origin'},async res=>{
   if(c.signal.aborted)return
   if(res.status===401||res.status===403){setReport(undefined);setState('guest');return}
   if(res.status===404){setReport(undefined);setState('error');setError('This circle is not accessible. Return to your circles.');return}
   if(!res.ok)throw Error()
   const data=parseCircleReport(await res.json())
   if(!data||selected&&data.board?.id!==selected)throw Error()
   if(!c.signal.aborted){setReport(data);setState('ready')}
  }).catch(()=>{if(!c.signal.aborted){setReport(undefined);setState('error');setError('Could not load your circles. Try again.')}})
  return()=>c.abort()
 },[selected,retry])
 useEffect(()=>{
  if(state!=='ready'||!board||board.archived)return
  const c=new AbortController();setCatalogue('loading')
  Promise.all([
   deadlineRead('/api/destinations?limit=24',{cache:'no-store',signal:c.signal},async res=>{if(!res.ok)throw Error();return publicRows(await res.json(),'destination')}),
   deadlineRead('/api/packages?view=cards&limit=24',{cache:'no-store',signal:c.signal},async res=>{if(!res.ok)throw Error();return publicRows(await res.json(),'package')})
  ]).then(([destination,packages])=>{if(!c.signal.aborted){setChoices({destination,package:packages});setCatalogue('ready')}}).catch(()=>{if(!c.signal.aborted)setCatalogue('error')})
  return()=>c.abort()
 },[state,board?.id,board?.archived,catalogueRetry])
 function select(id:string|null){if(busy)return;setInvite('');setNotice('');setError('');setValue('');setState('loading');setSelected(id);if(id===selected)setRetry(n=>n+1)}
 function refresh(){select(selected)}
 async function mutate(action:Action){
  if(writeLock.current||state!=='ready')return
  writeLock.current=true;setBusy(true);setInvite('');setNotice('');setError('')
  activeRead.current?.abort()
  try{
   const res=await fetch(endpoint,{method:'POST',cache:'no-store',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},body:JSON.stringify(action),signal:AbortSignal.timeout(12000)})
   if(res.status===401){setCode('');location.assign(login);return}
   if(res.status===403||res.status===404){setReport(undefined);setState('error');setError('Access or the selected circle changed. Return to your circles before trying again.');return}
   if(res.status===409){setError('The requested change is no longer eligible, or a circle limit has been reached. Refresh to check the current state.');return}
   if(res.status===400){setError('Check the supplied title, invite code, date or option.');return}
   if(!res.ok)throw Error()
   const data=parseCircleReport(await res.json(),action.action==='invite')
   if(!data)throw Error()
   if(action.action==='invite'&&!data.inviteCode){setError('Invite creation could not be confirmed. Refresh and revoke any unwanted available invite.');setReport(data);return}
   setReport(data);setState('ready')
   if(action.action==='invite'){setInvite(data.inviteCode!);setNotice('Invite created. Copy it yourself before leaving this view; it will not be shown again.')}
   else if(action.action==='create'||action.action==='redeem'){setTitle('');setCode('');setNotice(action.action==='create'?'Circle created.':'Circle joined.');if(data.board){setSelected(data.board.id)}}
   else if(action.action==='leave'){setSelected(null);setNotice('You left the circle.')}
   else if(action.action==='archive')setNotice('Circle archived. Your archived history remains read-only.')
   else {setNotice(action.action==='vote'?'Preference saved.':'Circle updated.');if(action.action==='add-option')setValue('')}
  }catch{setError('The change could not be confirmed. Refresh before attempting it again. No automatic retry was made.')}
  finally{writeLock.current=false;setBusy(false);if(action.action==='redeem')setCode('')}
 }
 async function copyInvite(){
  if(!invite)return
  try{await navigator.clipboard.writeText(invite);setNotice('Invite code copied. Nothing was sent.')}
  catch{inviteField.current?.focus();inviteField.current?.select();setNotice('Clipboard unavailable. Copy the selected code manually.')}
 }
 const dateBounds=circleDateBounds()
 const publicChoice=kind!=='date'&&catalogue==='ready'&&choices[kind].some(item=>item.value===value)
 const validOption=kind==='date'?validCircleDate(value):publicChoice
 const existing=board?.options.some(item=>item.kind===kind&&item.value===value)
 const disabled=busy||state!=='ready'
 return <><Header/><main lang={locale} id="main-content" tabIndex={-1} className={styles.shell}>
  <nav aria-label={tr("Breadcrumb")} className={styles.crumb}><a href="/account">{tr("Account")}</a> / {tr("Trip Planning Circle")}</nav>
  <section className={styles.hero}><p className="ri-eyebrow">{tr("Plan together, decide together")}</p><h1>{tr("Trip Planning Circle")}</h1><p>{tr("Discuss the next journey using shared public destinations, packages and possible dates. Invite people you trust with a one-time code and record preferences together.")}</p><p className={styles.caveat}>{tr("Private circle planning only. No private trip drafts, direct bookings, payments, contact details or external messages are shared.")}</p></section>
  {state==='loading'&&<p role="status" className={styles.panel}>{tr("Loading your circles.")}</p>}
  {state==='guest'&&<section className={styles.panel}><h2>{tr("Sign in to plan together")}</h2><p>{tr("Circles are visible only to the owner and invited members.")}</p><a href={login} className="ri-btn ri-btn-primary">{tr("Sign in")}</a></section>}
  {state==='error'&&<section className={styles.panel} role="alert"><h2>{tr("Circles unavailable")}</h2><p>{tr(error)}</p><button className="ri-btn ri-btn-outline" type="button" onClick={refresh}>{tr("Retry")}</button> <button className="ri-btn ri-btn-outline" type="button" onClick={()=>select(null)}>{tr("My circles")}</button></section>}
  {state==='ready'&&report&&<>
   {notice&&<p role="status" className={styles.notice}>{tr(notice)}</p>}{error&&<div role="alert" className={styles.error}>{tr(error)} <button type="button" className={styles.text} disabled={busy} onClick={refresh}>{tr("Refresh")}</button></div>}
   <div className={styles.layout}><aside className={styles.sidebar}><section className={styles.panel}><header className={styles.sectionHeader}><h2>{tr("My circles")}</h2><button className={styles.text} disabled={busy} type="button" onClick={refresh}>{tr("Refresh")}</button></header>
    {!report.boards.length?<p>{tr("No circles yet. Create one or enter a code.")}</p>:<ul className={styles.boardList}>{report.boards.map(item=><li key={item.id}><button type="button" disabled={busy} onClick={()=>select(item.id)} aria-current={board?.id===item.id?'true':undefined}><strong>{item.title}</strong><span>{tr(item.role==='owner'?'Owner':'Member')} &bull; {item.memberCount} {tr(item.memberCount===1?'member':'members')}{item.archived?' • '+tr('Archived'):''}</span></button></li>)}</ul>}
    <form className={styles.form} onSubmit={e=>{e.preventDefault();if(validCircleTitle(title))void mutate({action:'create',title:title.trim()})}}><h3>{tr("Create a circle")}</h3><label>{tr("Title shared with invitees")}<input maxLength={60} value={title} onChange={e=>setTitle(e.target.value)} placeholder={tr("e.g. A South India escape")} required/></label><small>{tr("Use a simple trip name, not a personal address or contact.")}</small><button className="ri-btn ri-btn-primary" disabled={disabled||!validCircleTitle(title)}>{tr("Create circle")}</button></form>
    <form className={styles.form} onSubmit={e=>{e.preventDefault();if(validCircleCode(code.trim()))void mutate({action:'redeem',code:code.trim()})}}><h3>{tr("Join a circle")}</h3><label>{tr("One-time invite code")}<input type="password" autoComplete="off" spellCheck={false} maxLength={43} value={code} onChange={e=>setCode(e.target.value)} required/></label><small>{tr("Enter the code provided privately by the owner.")}</small><button className="ri-btn ri-btn-outline" disabled={disabled||!validCircleCode(code.trim())}>{tr("Join circle")}</button></form>
   </section></aside>
   <div className={styles.main}>
   {!board?<section className={styles.panel}><h2>{tr("Choose a circle")}</h2><p>{tr("Open a circle to see its suggestions and cast your approval, or create a new one. Your private trip drafts remain separate.")}</p></section>:<>
    <section className={styles.panel}><header className={styles.sectionHeader}><div><p className="ri-eyebrow">{tr(board.archived?'Read-only archived circle':board.role==='owner'?'You own this circle':'You are a member')}</p><h2 tabIndex={-1} ref={boardHeading}>{board.title}</h2><p>{board.memberCount} {tr('active')} {tr(board.memberCount===1?'member':'members')} . {tr('Approvals are preferences, not booking confirmations.')}</p></div>{permissions?.leave&&<button type="button" className="ri-btn ri-btn-outline" disabled={busy} onClick={()=>{if(window.confirm(tr('Leave this circle? You will lose access to its shared plan.')))void mutate({action:'leave',id:board.id})}}>{tr("Leave circle")}</button>}</header>
     {permissions?.manage&&<div className={styles.invitePanel}><h3>{tr("Invite people you trust")}</h3><p>{tr("A one-time code is shown only when created. Share it yourself, not by public link. Owners may revoke an unused invite.")}</p><button type="button" className="ri-btn ri-btn-primary" disabled={busy||board.memberCount>=12} onClick={()=>void mutate({action:'invite',id:board.id})}>{tr("Generate invite code")}</button>{invite&&<div className={styles.codeBox}><label>{tr("One-time code (shown once)")}<input ref={inviteField} readOnly value={invite} onClick={e=>e.currentTarget.select()}/></label><button type="button" className="ri-btn ri-btn-outline" onClick={copyInvite}>{tr("Copy code")}</button><button type="button" className={styles.text} onClick={()=>setInvite('')}>{tr("Hide code")}</button></div>}</div>}
    </section>
    <section className={styles.panel}><header className={styles.sectionHeader}><div><p className="ri-eyebrow">Independent preferences</p><h2>{tr("Trip ideas and approvals")}</h2></div></header>
     {permissions?.manage&&<form className={styles.optionForm} onSubmit={e=>{e.preventDefault();if(validOption&&!existing&&board.options.length<12)void mutate({action:'add-option',id:board.id,kind,value})}}><label>{tr("Idea type")}<select value={kind} onChange={e=>{setKind(e.target.value as CircleKind);setValue('')}}>{Object.entries(optionTitle).map(([key,label])=><option key={key} value={key}>{tr(label)}</option>)}</select></label><label>{tr(optionTitle[kind])}{kind==='date'?<input type="date" min={dateBounds.min} max={dateBounds.max} value={value} onChange={e=>setValue(e.target.value)}/>:<select disabled={catalogue!=='ready'} value={value} onChange={e=>setValue(e.target.value)}><option value="">{t("Select published "+kind,"ప్రచురించిన "+tr(optionTitle[kind])+" ఎంచుకోండి")}</option>{choices[kind].map(item=><option key={item.value} value={item.value} lang="en">{item.label}</option>)}</select>}</label><button className="ri-btn ri-btn-primary" disabled={busy||!validOption||existing||board.options.length>=12}>{tr("Add idea")}</button>{catalogue==='error'&&kind!=='date'&&<p role="alert">Catalogue unavailable. <button className={styles.text} type="button" onClick={()=>setCatalogueRetry(n=>n+1)}>{tr("Retry")}</button></p>}</form>}
     {existing&&permissions?.manage&&<p className={styles.muted}>{tr("This idea is already listed.")}</p>}
     {!board.options.length?<p className={styles.muted}>{tr("No suggestions yet.")}</p>:<ul className={styles.options}>{board.options.map(item=><li key={item.id}><div><span className={styles.badge}>{tr(optionTitle[item.kind])}</span><h3 lang="en">{item.label}</h3><p>{item.approvals} {tr(item.approvals===1?'approval':'approvals')}{!item.available?' • '+tr('No longer available'):''}</p>{item.available&&item.kind!=='date'&&<a href={(item.kind==='destination'?'/destinations/':'/packages/')+item.value} className={styles.text}>{tr("Open public details")}</a>}</div><div className={styles.actions}>{permissions?.vote&&item.available&&<button type="button" className="ri-btn ri-btn-outline" aria-pressed={item.approvedByMe} disabled={busy} onClick={()=>void mutate({action:'vote',id:board.id,target:item.id,approved:!item.approvedByMe})}>{tr(item.approvedByMe?'Approved ✓':'Approve')}</button>}{permissions?.manage&&<button type="button" className={styles.text} disabled={busy} onClick={()=>void mutate({action:'remove-option',id:board.id,target:item.id})}>{tr("Remove idea")}</button>}</div></li>)}</ul>}
    </section>
    {board.role==='owner'&&<section className={styles.panel}><h2>{tr("Circle management")}</h2><h3>{tr("Anonymous members")}</h3><p className={styles.muted}>{tr("Only anonymous labels are listed. No email addresses or profile details are shown.")}</p><ul className={styles.options}>{board.members.map(item=><li key={item.id}><span>{tr(item.label)} &bull; {tr(item.active?'Active':'Inactive')}</span>{permissions?.manage&&item.active&&item.label!=='Owner'&&<button className={styles.text} type="button" disabled={busy} onClick={()=>{if(window.confirm(tr('Remove this member’s access to the circle?')))void mutate({action:'remove-member',id:board.id,target:item.id})}}>{tr("Remove member")}</button>}</li>)}</ul><h3>{tr("Invites")}</h3><ul className={styles.options}>{board.invites.map(item=><li key={item.id}><div><strong>{tr(item.status)}</strong><p>{tr("Created")} <span lang="en">{formatDate(item.created_at)}</span> &bull; {tr("expires")} <span lang="en">{formatDate(item.expires_at)}</span></p></div>{permissions?.manage&&item.status==='Available'&&<button type="button" className={styles.text} disabled={busy} onClick={()=>void mutate({action:'revoke-invite',id:board.id,target:item.id})}>{tr("Revoke")}</button>}</li>)}</ul>{permissions?.manage&&<div className={styles.archive}><h3>{tr("Archive circle")}</h3><p>{tr("This closes the circle permanently. You retain read-only history; members lose access. No private draft is deleted.")}</p><button type="button" className="ri-btn ri-btn-outline" disabled={busy} onClick={()=>{if(window.confirm(tr('Permanently archive this circle? Members will lose access.')))void mutate({action:'archive',id:board.id})}}>{tr("Archive circle")}</button></div>}</section>}
   </>}
   </div></div>
  </>}
 </main></>
}
