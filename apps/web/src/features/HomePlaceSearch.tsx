'use client'
import {useEffect,useRef,useState} from 'react'
import {useLocale} from '@/lib/locale'
import {homeSearchSuggestions} from './searchSuggestions'
import {readHomeQueries,recordHomeQuery,removeHomeQuery,clearRecentSearches,RECENT_SEARCH_KEY,RECENT_TRAVEL_EVENT} from './recentTravel'
export function HomePlaceSearch({published}:{published:readonly string[]}){
 const {t}=useLocale()
 const [query,setQuery]=useState(''),[open,setOpen]=useState(false),[history,setHistory]=useState<string[]>([]),[notice,setNotice]=useState('')
 const input=useRef<HTMLInputElement>(null),form=useRef<HTMLFormElement>(null),panel=useRef<HTMLDivElement>(null)
 const {direct,spelling}=homeSearchSuggestions(query,published)
 const recent=history.filter(value=>!query.trim()||value.toLowerCase().includes(query.trim().toLowerCase()))
 const directOptions=direct.filter(value=>!recent.some(term=>term.toLowerCase()===value.toLowerCase()))
 const spellingOptions=spelling.filter(value=>!recent.some(term=>term.toLowerCase()===value.toLowerCase()))
 const show=open&&(recent.length>0||directOptions.length>0||spellingOptions.length>0||history.length>0||notice.length>0)
 useEffect(()=>{
  const refresh=()=>setHistory(readHomeQueries())
  const storage=(event:StorageEvent)=>{if(event.key===RECENT_SEARCH_KEY||event.key===null)refresh()}
  const outside=(event:PointerEvent)=>{if(event.target instanceof Node&&!form.current?.contains(event.target)){setOpen(false);setNotice('')}}
  refresh();document.addEventListener('pointerdown',outside);window.addEventListener('storage',storage);window.addEventListener(RECENT_TRAVEL_EVENT,refresh)
  return()=>{document.removeEventListener('pointerdown',outside);window.removeEventListener('storage',storage);window.removeEventListener(RECENT_TRAVEL_EVENT,refresh)}
 },[])
 function go(value:string){
  const q=value.trim()
  if(q)recordHomeQuery(q)
  setOpen(false)
  window.location.assign('/packages'+(q?'?'+new URLSearchParams({q}):''))
 }
 function remove(value:string){
  const next=removeHomeQuery(value)
  if(next.saved){setHistory(next.queries);setNotice(t('Removed from this browser.','ఈ బ్రౌజర్ చరిత్ర నుంచి తొలగించబడింది.'))}
  else setNotice(t('Could not remove the search.','వెతుకులాటను తొలగించలేకపోయాము.'))
  input.current?.focus()
 }
 function clear(){
  if(clearRecentSearches()){setHistory([]);setNotice(t('Recent searches cleared.','ఇటీవలి వెతుకులాటలు తొలగించబడ్డాయి.'))}
  else setNotice(t('Could not clear the searches.','వెతుకులాటలను తొలగించలేకపోయాము.'))
  input.current?.focus()
 }
 return <form ref={form} role="search" action="/packages" method="get" className="ri-search-card ri-place-search" onSubmit={event=>{event.preventDefault();go(query)}} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget)){setOpen(false);setNotice('')}}} onKeyDown={event=>{
   if(event.key==='Escape'&&open){event.preventDefault();input.current?.focus();setOpen(false)}
   if(event.key==='ArrowDown'&&event.target===input.current&&show){const option=panel.current?.querySelector<HTMLButtonElement>('[data-search-option]');if(option){event.preventDefault();option.focus()}}
   else if(event.key==='ArrowDown'||event.key==='ArrowUp'){
    const options=Array.from(panel.current?.querySelectorAll<HTMLButtonElement>('[data-search-option]')??[]),i=options.indexOf(event.target as HTMLButtonElement)
    if(i>=0){event.preventDefault();const next=i+(event.key==='ArrowDown'?1:-1);if(next<0)input.current?.focus();else options[Math.min(next,options.length-1)]?.focus()}
   }
 }}>
  <div className="ri-place-field"><label htmlFor="home-place"><span>{t('Where to go?','ఎక్కడికి వెళ్లాలి?')}</span></label><input id="home-place" ref={input} name="q" type="search" autoComplete="off" value={query} maxLength={100} placeholder={t('State, city, location or attraction','రాష్ట్రం, నగరం, ప్రదేశం లేదా ఆకర్షణ')} onFocus={()=>setOpen(true)} onClick={()=>setOpen(true)} onChange={event=>{setQuery(event.target.value);setOpen(true);setNotice('')}} aria-controls={show?'home-place-suggestions':undefined} aria-describedby={show?'home-search-hint':undefined}/>
   {show&&<div ref={panel} id="home-place-suggestions" role="region" onPointerDown={event=>{if(event.target instanceof Element&&event.target.closest('button'))event.preventDefault()}} className="ri-place-suggestions" aria-label={t('Search suggestions','వెతుకులాట సూచనలు')}>
    {history.length>0&&<div className="ri-place-history-heading"><strong>{t('Recent searches','ఇటీవలి వెతుకులాటలు')}</strong><button type="button" onClick={clear}>{t('Clear all','అన్నీ తొలగించండి')}</button></div>}
    {recent.length>0&&<ul>{recent.map(value=><li key={value}><button type="button" data-search-option onClick={()=>go(value)}>{value}</button><button type="button" className="ri-place-delete" aria-label={t('Remove','తొలగించండి')+' '+value} onClick={()=>remove(value)}>×</button></li>)}</ul>}
    {directOptions.length>0&&<><strong className="ri-place-label">{t('Suggested places','సూచించిన ప్రదేశాలు')}</strong><ul>{directOptions.map(value=><li key={value}><button type="button" data-search-option onClick={()=>go(value)}>{value}</button></li>)}</ul></>}
    {spellingOptions.length>0&&<><strong className="ri-place-label">{t('Did you mean?','ఇది ఉద్దేశించారా?')}</strong><ul>{spellingOptions.map(value=><li key={value}><button type="button" data-search-option onClick={()=>go(value)}>{value}</button></li>)}</ul></>}
    <p id="home-search-hint">{t('Recent public place searches stay in this browser only.','ఇటీవలి పబ్లిక్ ప్రదేశాల వెతుకులాటలు ఈ బ్రౌజర్‌లో మాత్రమే ఉంటాయి.')}</p>
    {notice&&<p role="status">{notice}</p>}
   </div>}
  </div>
  <button className="ri-btn ri-btn-primary ri-place-submit" type="submit"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>{t('Search','వెతకండి')}</button>
 </form>
}
