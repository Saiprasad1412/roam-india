'use client'
import {useLocale} from '@/lib/locale'
import {discoveryText} from '@/features/discoveryLocale'
import { useEffect, useId, useRef, useSyncExternalStore, type ReactNode } from 'react'
import styles from './FilterSheet.module.css'

const MOBILE_QUERY = '(max-width: 760px)'
function subscribe(callback:()=>void) {
  const query=window.matchMedia(MOBILE_QUERY)
  query.addEventListener('change',callback)
  return ()=>query.removeEventListener('change',callback)
}
const mobileSnapshot=()=>window.matchMedia(MOBILE_QUERY).matches
const serverSnapshot=()=>false

type FilterSheetProps={
  open:boolean
  onOpenChange:(open:boolean)=>void
  activeCount?:number
  title?:string
  triggerLabel?:string
  description?:string
  children:ReactNode
}

/**
 * One copy of the controlled criteria form: inline on desktop, native modal on
 * mobile. Children own all draft, validation, reset and submit logic.
 */
export function FilterSheet({open,onOpenChange,activeCount=0,title='Filter packages',triggerLabel='Filters',description='Refine your search. Apply the filters when ready.',children}:FilterSheetProps) {
 const {locale,t}=useLocale();const tx=(english:string)=>discoveryText(locale,english)
  const mobile=useSyncExternalStore(subscribe,mobileSnapshot,serverSnapshot)
  const dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null),closeButton=useRef<HTMLButtonElement>(null)
  const closeHandler=useRef(onOpenChange)
  const previouslyOpen=useRef(false)
  const id=useId(), titleId=id+'-title',descriptionId=id+'-description'
  useEffect(()=>{closeHandler.current=onOpenChange},[onOpenChange])

  useEffect(()=>{
    const node=dialog.current
    if(!mobile){
      if(open)closeHandler.current(false)
      previouslyOpen.current=false
      return
    }
    if(!node)return
    if(open&&!node.open){
      node.showModal()
      closeButton.current?.focus({preventScroll:true})
      previouslyOpen.current=true
    }else if(!open&&node.open){
      node.close()
    }
    if(!open&&previouslyOpen.current){
      previouslyOpen.current=false
      trigger.current?.focus({preventScroll:true})
    }
  },[mobile,open])

  if(!mobile)return <div className={styles.desktop}><span className={styles.mobilePlaceholder} aria-hidden="true">{tx("Filters")}</span><div className={styles.desktopForm}>{children}</div></div>
  return <>
    <button ref={trigger} type="button" className={styles.trigger} aria-haspopup="dialog" aria-expanded={open} aria-controls={id}
      onClick={()=>onOpenChange(true)}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.5" fill="white"/><circle cx="15" cy="17" r="2.5" fill="white"/></svg>
      {triggerLabel}{activeCount>0&&<span className={styles.count} aria-label={activeCount+t(' active filters',' అమలులో ఉన్న ఫిల్టర్లు')}>{activeCount}</span>}
    </button>
    <dialog lang={locale} ref={dialog} id={id} aria-labelledby={titleId} aria-describedby={description?descriptionId:undefined} className={styles.sheet}
      onCancel={event=>{event.preventDefault();onOpenChange(false)}}
      onClose={()=>{if(open)onOpenChange(false)}}>
      <div className={styles.sheetInner}>
        <header className={styles.header}>
          <div><h2 id={titleId}>{title}</h2>{description&&<p id={descriptionId}>{description}</p>}</div>
          <button ref={closeButton} type="button" className={styles.close} aria-label={tx("Close filters")} onClick={()=>onOpenChange(false)}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
          </button>
        </header>
        <div className={styles.content}>{children}</div>
      </div>
    </dialog>
  </>
}
