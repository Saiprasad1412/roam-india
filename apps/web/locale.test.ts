import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeLocale,LOCALE_KEY} from './src/lib/locale'
import {shellText,shellTelugu} from './src/lib/shellLocale'
import {authText} from './src/features/authLocale'
test('locale preference permits only a fixed enum and defaults to English',()=>{
 assert.equal(normalizeLocale('te'),'te');for(const invalid of [null,undefined,{},'en','telugu','../te','private text'])assert.equal(normalizeLocale(invalid),'en');assert.equal(LOCALE_KEY,'roam-ui-locale-v1')
})
test('common nav, account and footer translations use actual Telugu script and preserve English',()=>{
 for(const label of ['Destinations','Tour Packages','Join a Trip','Wishlist','Sign In','Sign out','Trip Planning Circle','Help Centre','Privacy Policy','Back to top']){assert.match(shellText(label,'te'),/[\u0c00-\u0c7f]/);assert.equal(shellText(label,'en'),label)}
 assert.equal(shellText('Untranslated catalogue entry','te'),'Untranslated catalogue entry');assert.ok(Object.keys(shellTelugu).length>50)
})
test('authentication errors and login actions have genuine Telugu text without translating enum values',()=>{
 for(const text of ['Sign in','Create account','Email or password is incorrect.','Use 8 to 128 characters. Longer passwords are stronger.','Forgot password?']){assert.match(authText(text,'te'),/[\u0c00-\u0c7f]/);assert.equal(authText(text,'en'),text)}
 assert.equal(authText('customer','te'),'customer')
})

import {createLocaleStore,serverSnapshot,LOCALE_EVENT} from './src/lib/locale'
test('cached locale snapshot uses one browser listener pair and syncs across tabs',()=>{
 class CountedTarget extends EventTarget {
  adds=0;removes=0
  override addEventListener(...args:Parameters<EventTarget['addEventListener']>){this.adds++;super.addEventListener(...args)}
  override removeEventListener(...args:Parameters<EventTarget['removeEventListener']>){this.removes++;super.removeEventListener(...args)}
 }
 const target=new CountedTarget()
 let raw:string|null='te',reads=0
 const store=createLocaleStore(()=>({target,storage:()=>({getItem(){reads++;return raw},setItem(_k,v){raw=v}})}))
 assert.equal(serverSnapshot(),'en')
 assert.equal(store.snapshot(),'te');assert.equal(store.snapshot(),'te');assert.equal(reads,1)
 let a=0,b=0
 const offA=store.subscribe(()=>a++),offB=store.subscribe(()=>b++)
 assert.equal(target.adds,2);assert.equal(reads,2)
 const event=(key:string|null)=>{const e=new Event('storage');Object.defineProperty(e,'key',{value:key});target.dispatchEvent(e)}
 raw='en';event('unrelated');assert.equal(store.snapshot(),'te');assert.equal(a,0);assert.equal(reads,2)
 event(LOCALE_KEY);assert.equal(store.snapshot(),'en');assert.equal(a,1);assert.equal(b,1)
 event(LOCALE_KEY);assert.equal(a,1)
 store.setLocale('te');assert.equal(raw,'te');assert.equal(store.snapshot(),'te');assert.equal(a,2);assert.equal(b,2)
 raw='en';target.dispatchEvent(new Event(LOCALE_EVENT));assert.equal(store.snapshot(),'en');assert.equal(a,3)
 raw=null;event(null);assert.equal(store.snapshot(),'te');assert.equal(a,4)
 offA();assert.equal(target.removes,0);offB();assert.equal(target.removes,2)
 raw='not-a-locale';const offC=store.subscribe(()=>{});assert.equal(store.snapshot(),'en');assert.equal(target.adds,4);offC()
})
test('blocked storage falls back to a session-local setting, SSR remains English',()=>{
 const target=new EventTarget()
 const denied=()=>{throw Error('blocked')}
 const store=createLocaleStore(()=>({target,storage:denied}))
 assert.equal(store.snapshot(),'en')
 let updates=0;const off=store.subscribe(()=>updates++)
 store.setLocale('te');assert.equal(store.snapshot(),'te');assert.equal(serverSnapshot(),'en');assert.equal(updates,1)
 store.setLocale('te');assert.equal(updates,1);off()
 const offAgain=store.subscribe(()=>updates++);assert.equal(store.snapshot(),'te');store.setLocale('en');assert.equal(store.snapshot(),'en');assert.equal(updates,2);offAgain()
 const server=createLocaleStore(()=>undefined);assert.equal(server.snapshot(),'en')
 const readOnly=createLocaleStore(()=>({target:new EventTarget(),storage:()=>({getItem:()=> 'en',setItem:denied})}))
 readOnly.setLocale('te');assert.equal(readOnly.snapshot(),'te')
})

import {readFileSync} from 'node:fs'
test('public locale preference is a labelled footer control, absent from primary navigation',()=>{
 const header=readFileSync(new URL('./src/components/Header.tsx',import.meta.url),'utf8'),footer=readFileSync(new URL('./src/components/Footer.tsx',import.meta.url),'utf8')
 assert.doesNotMatch(header,/setLocale\(|ri-locale-control/)
 assert.match(header,/ri-locale-preview/)
 assert.match(footer,/ri-footer-language/);assert.match(footer,/setLocale\(event.target.value==='te'\?'te':'en'\)/)
 assert.match(footer,/<option value="en" lang="en">English<\/option>/);assert.match(footer,/<option value="te" lang="te">/)
})

test('Plan a Trip is the independent builder navigation label, not Trip Finder',()=>{
 const header=readFileSync(new URL('./src/components/Header.tsx',import.meta.url),'utf8'),footer=readFileSync(new URL('./src/components/Footer.tsx',import.meta.url),'utf8')
 for(const source of [header,footer]){assert.match(source,/'Plan a Trip','\/customize'|'\/customize','Plan a Trip'/);assert.doesNotMatch(source,/Trip Finder|Build a custom trip|\/planner/)}
 assert.match(shellText('Plan a Trip','te'),/[\u0c00-\u0c7f]/)
})
