'use client'
import {useLocale} from '@/lib/locale'
import {privateText} from './privateLocale'
import {useEffect,useId,useRef,useState,type ReactNode} from 'react'
import type {PlanInput} from '../../../../contracts/trips'
import {draftShareSummary,emptyDraftShare,shortlistCopy,MAX_SHARED_PACKAGES,type DraftShareSelection,type PublicSharePackage} from './safeShare'
import styles from './SharePlanningSummary.module.css'

function ShareDialog({title,trigger,description,children,text,onReset}:{title:string;trigger:string;description:string;children:ReactNode;text:string;onReset:()=>void}){
 const {locale,t}=useLocale();const tx=(english:string)=>privateText(locale,english)
 const id=useId(),dialog=useRef<HTMLDialogElement>(null),button=useRef<HTMLButtonElement>(null),preview=useRef<HTMLTextAreaElement>(null),close=useRef<HTMLButtonElement>(null)
 const [notice,setNotice]=useState('')
 const [reviewed,setReviewed]=useState(false)
 useEffect(()=>{setReviewed(false);setNotice('')},[text])
 function open(){onReset();setReviewed(false);setNotice('');dialog.current?.showModal();close.current?.focus()}
 async function copy(){
  if(!text||!reviewed)return
  try{await navigator.clipboard.writeText(text);setNotice('Selected summary copied. Nothing was sent.')}
  catch{preview.current?.focus();preview.current?.select();setNotice('Clipboard unavailable. Select and copy the preview manually.')}
 }
 return <><button lang={locale} ref={button} type="button" className="ri-btn ri-btn-outline" aria-haspopup="dialog" onClick={open}>{tx(trigger)}</button>
  <dialog lang={locale} ref={dialog} className={styles.dialog} aria-labelledby={id+'-title'} aria-describedby={id+'-description'} onClose={()=>{onReset();setReviewed(false);setNotice('');button.current?.focus()}}>
   <div className={styles.body}><header><div><p className="ri-eyebrow">{tx("Private review before copying")}</p><h2 id={id+'-title'}>{tx(title)}</h2></div><button ref={close} type="button" className={styles.close} onClick={()=>dialog.current?.close()} aria-label={tx("Close share preview")}>x</button></header>
   <p id={id+'-description'} className={styles.description}>{tx(description)}</p>
   {children}
   {locale==="te"&&<p className={styles.description}>కాపీ అయ్యే సారాంశం ఇంగ్లీష్‌లో ఉంటుంది.</p>}<label className={styles.previewLabel}>{tx("Copy preview")}<textarea lang="en" ref={preview} readOnly rows={6} value={text} placeholder={tx("Select the details to include. Nothing is selected by default.")}/></label>
   <label className={styles.review}><input type="checkbox" checked={reviewed} disabled={!text} onChange={e=>setReviewed(e.target.checked)}/>{tx("I reviewed the exact text and want to copy it.")}</label>
   <div className={styles.actions}><button type="button" className="ri-btn ri-btn-outline" onClick={()=>dialog.current?.close()}>{tx("Cancel")}</button><button type="button" className="ri-btn ri-btn-primary" disabled={!text||!reviewed} onClick={copy}>{tx("Copy selected summary")}</button></div>
   <p role="status" className={styles.notice}>{tx(notice)}</p></div>
  </dialog></>
}
export function ShareShortlist({items}:{items:readonly PublicSharePackage[]}){
 const {locale,t}=useLocale();const tx=(english:string)=>privateText(locale,english)
 const [chosen,setChosen]=useState<string[]>([]),[origin,setOrigin]=useState('')
 const text=shortlistCopy(items,chosen,origin)
 return <ShareDialog title={tx("Share selected journeys")} trigger="Share shortlist" description="Choose published package names and links only. No account identity, saved dates, prices or private trip details are copied. Local preview links may not work elsewhere." text={text} onReset={()=>{setChosen([]);setOrigin(location.origin)}}>
  <fieldset className={styles.options}><legend>{t("Packages to include","చేర్చాల్సిన ప్యాకేజీలు")} ({chosen.length}/{MAX_SHARED_PACKAGES})</legend>{items.map(item=><label key={item.slug}><input type="checkbox" checked={chosen.includes(item.slug)} disabled={!chosen.includes(item.slug)&&chosen.length>=MAX_SHARED_PACKAGES} onChange={e=>setChosen(old=>e.target.checked?[...old,item.slug]:old.filter(value=>value!==item.slug))}/><span lang="en">{item.title}</span></label>)}</fieldset>
 </ShareDialog>
}
export function ShareCustomDraft({trip}:{trip:PlanInput}){
 const {locale,t}=useLocale();const tx=(english:string)=>privateText(locale,english)
 const [selected,setSelected]=useState<DraftShareSelection>(emptyDraftShare)
 const summary=draftShareSummary(trip,selected)
 return <ShareDialog title={tx("Share a planning summary")} trigger="Share plan summary" description="Choose only the public route names and generic details you want to copy. Notes, exact dates, origin addresses, account IDs, draft links and any unrecognized private text are always excluded. This does not create shared access or an invitation." text={summary.text} onReset={()=>setSelected(emptyDraftShare)}>
  <fieldset className={styles.options}><legend>{tx("Details to include")}</legend>{([
   ['route','Recognized public route stops'],['days','Number of planning days'],['activities','Recognized public day-by-day stops and attractions'],['services','Generic selected service categories']
  ] as const).map(([key,label])=><label key={key}><input type="checkbox" checked={selected[key]} onChange={e=>setSelected(old=>({...old,[key]:e.target.checked}))}/>{tx(label)}</label>)}</fieldset>
  {summary.omitted>0&&<p className={styles.description}>{summary.omitted} {t("unrecognized entries excluded for privacy.","గుర్తించని వివరాలు గోప్యత కోసం తొలగించబడ్డాయి.")}</p>}
 </ShareDialog>
}
