'use client'
import {useLocale} from '@/lib/locale'
import {recordsText} from '@/features/recordsLocale'
import {Header} from '@/components/Header'

import { useEffect,useState } from 'react'
import type { PrivateReview } from '../../../../contracts/privateReviews'
import {readCollection,type CollectionState} from '@/lib/collectionLoad'

const button='rounded-lg bg-brand px-4 py-2 text-white disabled:opacity-50'
const link='text-brand underline disabled:opacity-50'

function Draft({row,busy,send}:{row:PrivateReview,busy:boolean,send:(action:string,fields?:object)=>void}) {
 const {locale}=useLocale();const tx=(value:string)=>recordsText(value,locale)
  const [rating,setRating]=useState(row.rating??0)
  const [text,setText]=useState(row.body??'')
  const dirty=rating!==row.rating || text!==row.body
  return <form onSubmit={e=>{e.preventDefault();send('save',{rating,text})}}>
    <fieldset className="grid gap-3" disabled={busy}>
      <label>{tx("Demo rating")} <select className="rounded border p-2" required value={rating||''} onChange={e=>setRating(Number(e.target.value))}>
        <option value="">{tx("Select")}</option>
        {[1,2,3,4,5].map(n=><option key={n} value={n}>{n} {tx('of 5')}</option>)}
      </select></label>
      <label>{tx("Fictional feedback · 10-500 characters")}
        <textarea className="mt-1 block w-full rounded border p-3" required minLength={10} maxLength={500}
          value={text} onChange={e=>setText(e.target.value)}/>
      </label>
      <p>{tx("Use one paragraph of words and simple punctuation. Omit names, numbers, contacts and personal information.")}</p>
      <button className={button} disabled={!dirty && row.status==='draft'}>{tx("Save private draft")}</button>
      {row.status==='draft' && <button className={link} type="button" disabled={dirty} onClick={()=>send('submit')}>
        {tx(dirty?'Save changes before submitting':'Submit saved draft for local support review')}</button>}
    </fieldset>
  </form>
}

export function PrivateReviews({staff=false}:{staff?:boolean}) {
 const {locale}=useLocale();const tx=(value:string)=>recordsText(value,staff?'en':locale)
  const endpoint=staff?'/api/auth/workspace/support/reviews':'/api/auth/reviews'
  const [collection,setCollection]=useState<CollectionState<PrivateReview>>({status:'loading'})
  const rows=collection.status==='ready'?collection.rows:[]
  const [page,setPage]=useState(1)
  const [version,refresh]=useState(0)
  const [busy,setBusy]=useState(true)
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  function signIn() {
    setCollection({status:'redirecting'})
    setNotice('')
    location.replace(staff?'/workspace/login':'/login?returnTo=/reviews')
  }
  useEffect(()=>{
    const controller=new AbortController()
    const {signal}=controller
    setBusy(true)
    setCollection({status:'loading'})
    setError('')
    fetch(endpoint+'?page='+page,{cache:'no-store',signal}).then(async res=>{
      const next=await readCollection<PrivateReview>(res)
      if (signal.aborted) return
      if (next.status==='redirecting') {signIn();return}
      setCollection(next)
      if (next.status==='unavailable') setError('Could not load reviews. Please refresh.')
    }).catch(()=>{if (!signal.aborted) {
      setError('Could not load reviews. Please refresh.')
      setCollection({status:'unavailable'})
    }})
      .finally(()=>{if (!signal.aborted) setBusy(false)})
    return ()=>controller.abort()
  },[endpoint,page,staff,version])

  useEffect(()=>{
    const refreshOnRestore=(event:PageTransitionEvent)=>{
      if (!event.persisted) return
      setCollection({status:'loading'})
      setNotice('')
      refresh(v=>v+1)
    }
    window.addEventListener('pageshow',refreshOnRestore)
    return ()=>window.removeEventListener('pageshow',refreshOnRestore)
  },[])

  const waiting=busy || collection.status==='loading' || collection.status==='redirecting'

  async function send(row:PrivateReview,action:string,fields?:object) {
    if (waiting) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},
        body:JSON.stringify({reference:row.reference,revision:row.revision,action,...fields})})
      if (res.status===401) {signIn();return}
      if (res.status===403) {
        setCollection({status:'unavailable'})
        setError('Access unavailable. Refresh to check the current account.')
        setBusy(false)
        return
      }
      if (!res.ok) {
        setError(res.status===400?'Check the rating and remove unsupported characters or private details.'
          :'Could not confirm this revision. Refresh before trying again.')
        setBusy(false)
        return
      }
      setNotice(action==='save'?'Draft saved.':action==='submit'?'Submitted privately.':'Moderation decision recorded.')
      refresh(n=>n+1)
    } catch {setError('Unable to confirm changes. Refresh to check.');setBusy(false)}
  }

  return <>{!staff&&<Header/>}<main lang={staff?'en':locale} id="main-content" tabIndex={-1} className="ri-workflow mx-auto max-w-2xl px-5 py-10">
    <a className={link} href={staff?'/workspace/support':'/account'}>{tx(staff?'Support workspace':'Account')}</a>
    <h1 className="my-5 text-3xl font-semibold">{tx(staff?'Moderate demo reviews':'Private demo reviews')}</h1>
    <p>{tx("Local simulation only. These reviews are never published and do not verify travel.")}</p>
    {!staff && <p>{tx("Active demo bookings appear when all three planning checks are complete. Only submitted drafts reach support.")}</p>}
    <button className={link+' my-4'} disabled={waiting} onClick={()=>{setNotice('');refresh(v=>v+1)}}>{tx("Refresh")}</button>
    <p role="status">{tx(collection.status==='redirecting'?'Redirecting to sign in.':waiting?'Updating reviews…':notice)}</p>
    {error && <p role="alert">{tx(error)}</p>}
    {!waiting && !error && collection.status==='ready' && !rows.length && <p>{tx(staff?'No pending submissions here.':'No eligible demo bookings here.')}</p>}
    {rows.slice(0,10).map(row=><article className="my-5 border-t border-ink/15 pt-4" key={row.reference+row.revision}>
      <h2 className="text-xl font-semibold wrap-anywhere" lang="en">{staff?'Submission '+row.reference:row.title+' · '+row.date}</h2>
      <p className="my-3">{tx(row.status==='changes'?'Changes requested. Edit and save before resubmitting.':row.status)} · {tx('Revision')} {row.revision}</p>
      {!staff && ['new','draft','changes'].includes(row.status)
        ? <Draft row={row} busy={waiting} send={(action,fields)=>send(row,action,fields)}/>
        : <p className="wrap-anywhere">{tx("Demo rating")} {row.rating}/5 · <span dir="auto">{row.body}</span></p>}
      {staff && <div className="mt-4 flex flex-wrap gap-4">
        <button className={button} disabled={waiting} onClick={()=>send(row,'reviewed')}>Mark reviewed · keep private</button>
        <button className={link} disabled={waiting} onClick={()=>send(row,'changes')}>Request changes</button>
      </div>}
    </article>)}
    <nav aria-label={tx("Review pages")} className="flex gap-5">
      {page>1 && <button className={link} disabled={waiting} onClick={()=>setPage(page-1)}>{tx("Previous")}</button>}
      {rows.length>10 && page<10000 && <button className={link} disabled={waiting} onClick={()=>setPage(page+1)}>{tx("Next")}</button>}
    </nav>
  </main></>
}
