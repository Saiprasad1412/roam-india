'use client'
import {useSyncExternalStore} from 'react'
export type Locale='en'|'te'
export const LOCALE_KEY='roam-ui-locale-v1'
export const LOCALE_EVENT='roam:ui-locale-change'
export const normalizeLocale=(value:unknown):Locale=>value==='te'?'te':'en'
export const serverSnapshot=():Locale=>'en'
type BrowserHost={target:EventTarget;storage:()=>Pick<Storage,'getItem'|'setItem'>}

// One browser listener pair for the whole store. Snapshot reads are cached;
// actual storage reads only happen at initialization, a subscription boundary,
// or a relevant cross-tab/update event.
export function createLocaleStore(browser:()=>BrowserHost|undefined){
 const subscribers=new Set<()=>void>()
 let sessionLocale:Locale='en'
 let cached:Locale='en'
 let initialized=false
 let localOverride=false
 let target:EventTarget|undefined
 function read():Locale{
  if(localOverride)return sessionLocale
  try{const raw=browser()?.storage().getItem(LOCALE_KEY);return raw==null?sessionLocale:normalizeLocale(raw)}
  catch{return sessionLocale}
 }
 function publish(next:Locale){
  initialized=true
  if(next===cached)return
  cached=next
  for(const callback of [...subscribers])callback()
 }
 function sync(){publish(read())}
 function storage(event:Event){
  const key=(event as StorageEvent).key
  if(key===LOCALE_KEY||key===null){localOverride=false;sync()}
 }
 function snapshot():Locale{
  if(!initialized&&browser()){cached=read();initialized=true}
  return cached
 }
 function subscribe(callback:()=>void){
  if(subscribers.size===0){
   target=browser()?.target
   target?.addEventListener(LOCALE_EVENT,sync)
   target?.addEventListener('storage',storage)
   sync()
  }
  subscribers.add(callback)
  return()=>{
   subscribers.delete(callback)
   if(subscribers.size===0){
    target?.removeEventListener(LOCALE_EVENT,sync)
    target?.removeEventListener('storage',storage)
    target=undefined
   }
  }
 }
 function setLocale(value:Locale){
  sessionLocale=normalizeLocale(value)
  try{browser()?.storage().setItem(LOCALE_KEY,sessionLocale);localOverride=false}
  catch{localOverride=true}
  publish(sessionLocale)
  browser()?.target.dispatchEvent(new Event(LOCALE_EVENT))
 }
 return {snapshot,subscribe,setLocale}
}
const store=createLocaleStore(()=>typeof window==='undefined'?undefined:{target:window,storage:()=>window.localStorage})
export const setLocale=store.setLocale
const toolsByLocale={
 en:{locale:'en' as const,setLocale,t:(en:string,_te:string)=>en},
 te:{locale:'te' as const,setLocale,t:(_en:string,te:string)=>te},
}
export function useLocale(){
 const locale=useSyncExternalStore(store.subscribe,store.snapshot,serverSnapshot)
 return toolsByLocale[locale]
}
