'use client'
import {useSyncExternalStore} from 'react'
export type Locale='en'|'te'
export const LOCALE_KEY='roam-ui-locale-v1'
const LOCALE_EVENT='roam:ui-locale-change'
export const normalizeLocale=(value:unknown):Locale=>value==='te'?'te':'en'
const serverSnapshot=():Locale=>'en'
let sessionLocale:Locale='en'
function snapshot():Locale{try{const raw=localStorage.getItem(LOCALE_KEY);return raw===null?sessionLocale:normalizeLocale(raw)}catch{return sessionLocale}}
function subscribe(callback:()=>void){const storage=(event:StorageEvent)=>{if(event.key===LOCALE_KEY||event.key===null)callback()};window.addEventListener(LOCALE_EVENT,callback);window.addEventListener('storage',storage);return()=>{window.removeEventListener(LOCALE_EVENT,callback);window.removeEventListener('storage',storage)}}
export function setLocale(value:Locale){sessionLocale=normalizeLocale(value);try{localStorage.setItem(LOCALE_KEY,sessionLocale)}catch{}window.dispatchEvent(new Event(LOCALE_EVENT))}
export function useLocale(){const locale=useSyncExternalStore(subscribe,snapshot,serverSnapshot);return {locale,setLocale,t:(en:string,te:string)=>locale==='te'?te:en}}