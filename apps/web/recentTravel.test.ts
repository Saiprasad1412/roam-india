import test from 'node:test'
import assert from 'node:assert/strict'
import {parsePackageSearch} from './src/features/packageSearch'
import {canonicalRecentSearch,addRecentSearch,normalizeRecentSearches,addRecentView,normalizeRecentViews,clearRecentSearches,clearRecentViews,RECENT_SEARCH_KEY,RECENT_VIEW_KEY,RECENT_TRAVEL_EVENT} from './src/features/recentTravel'
const now=Date.parse('2027-01-02T00:00:00Z')
const state=(query:string)=>parsePackageSearch(new URLSearchParams(query),now)

test('recent searches preserve only validated public catalogue vocabulary and canonical filter values, never a private typed note',()=>{
 const entry=canonicalRecentSearch(state('q=borra+caves&pickup=visakhapatnam&region=Andhra+Pradesh&days=3&budget=20000&date=2027-01-20&flex=3&page=2'),now,['Visakhapatnam'])
 assert.ok(entry)
 const params=new URLSearchParams(entry)
 assert.equal(params.get('q'),'Borra Caves')
 assert.equal(params.get('pickup'),'Visakhapatnam')
 assert.equal(params.get('page'),null)
 assert.equal(params.get('flex'),'3')
 assert.equal(canonicalRecentSearch(state('q=private+home+address&budget=15000'),now),null)
 assert.equal(canonicalRecentSearch(state('pickup=private+flat&days=3'),now),null)
 assert.equal(canonicalRecentSearch(state('q=araku&pickup=Hyderabad'),now,['Kochi']),null)
 assert.equal(canonicalRecentSearch(state('q=someone%40example.com'),now),null)
 assert.equal(canonicalRecentSearch(state('destination=unknown-private-slug'),now),null)
 assert.equal(canonicalRecentSearch(state('sort=low'),now),null)
})
test('recent search storage rejects malformed/duplicated fields and expired dates, caps and deduplicates canonical history',()=>{
 const values=normalizeRecentSearches(['q=Araku&q=Hyderabad','date=2027-01-01&days=3','q=Araku&next=//evil.test','q=private+note','q=Araku','q=araku','region=Kerala'],now)
 assert.deepEqual(values,['q=Araku','region=Kerala'])
 let history:string[]=[]
 for(let index=1;index<=9;index++)history=addRecentSearch(history,state('q=Araku&budget='+index*1000),now)
 assert.equal(history.length,6)
 assert.equal(new URLSearchParams(history[0]).get('budget'),'9000')
 history=addRecentSearch(history,state('q=Araku&budget=8000'),now)
 assert.equal(new URLSearchParams(history[0]).get('budget'),'8000')
 assert.equal(history.length,6)
})
test('recently viewed holds only bounded valid slug strings and deduplicates newest views, excluding private-looking text structures',()=>{
 let history:string[]=[]
 for(let index=1;index<=9;index++)history=addRecentView(history,'fictional-tour-'+index)
 assert.equal(history.length,6)
 assert.equal(history[0],'fictional-tour-9')
 history=addRecentView(history,'fictional-tour-8')
 assert.equal(history[0],'fictional-tour-8')
 assert.deepEqual(normalizeRecentViews(['coffee-walk','coffee-walk','../private','someone@example.com',{slug:'other'}]),['coffee-walk'])
})
test('browser reset removes only the two owned history keys and dispatches local update events',()=>{
 const values=new Map<string,string>([[RECENT_SEARCH_KEY,'["q=Araku"]'],[RECENT_VIEW_KEY,'["coffee-walk"]'],['unrelated','keep']])
 const events=new EventTarget()
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(key:string)=>values.get(key)||null,setItem:(key:string,value:string)=>values.set(key,value),removeItem:(key:string)=>values.delete(key)}})
 Object.defineProperty(globalThis,'window',{configurable:true,value:events})
 let count=0;events.addEventListener(RECENT_TRAVEL_EVENT,()=>count++)
 try{
  assert.equal(clearRecentSearches(),true)
  assert.equal(clearRecentViews(),true)
  assert.equal(values.has(RECENT_SEARCH_KEY),false)
  assert.equal(values.has(RECENT_VIEW_KEY),false)
  assert.equal(values.get('unrelated'),'keep')
  assert.equal(count,2)
 }finally{Reflect.deleteProperty(globalThis,'localStorage');Reflect.deleteProperty(globalThis,'window')}
})
test('recent search stores only the public enum travel theme and rejects corrupt stored theme',()=>{
 assert.equal(canonicalRecentSearch(state('theme=food'),now),'theme=food')
 assert.deepEqual(normalizeRecentSearches(['theme=coast','theme=family','theme=coast&theme=nature','theme=__proto__'],now),['theme=coast'])
})

test('recent search accepts only reviewed activity enums and canonical long-weekend length',()=>{
 const query=canonicalRecentSearch(state('days=long-weekend&activity=canoe'),now)
 assert.equal(new URLSearchParams(query??'').get('days'),'long-weekend')
 assert.equal(new URLSearchParams(query??'').get('activity'),'canoe')
 assert.deepEqual(normalizeRecentSearches(['activity=wildlife','activity=hike&activity=canoe','days=long-weekend&activity=hike'],now),['days=long-weekend&activity=hike'])
})

import {homeRecentQueries,addHomeQuery,canonicalHomeQuery,recordHomeQuery,removeHomeQuery} from './src/features/recentTravel'
test('home history migrates only exact public queries, discards other legacy filters and refuses private terms',()=>{
 assert.deepEqual(homeRecentQueries(['q=Araku&budget=5000','q=araku','q=Hyderabad&pickup=Kochi','q=private+note','q=Araku&q=Kochi','q=Araku&unknown=secret','region=Kerala']),['Araku','Hyderabad'])
 assert.equal(canonicalHomeQuery('person@example.com'),null)
 assert.equal(canonicalHomeQuery('Arkau'),null)
 assert.deepEqual(addHomeQuery(['Araku','Hyderabad'],'hyderabad'),['Hyderabad','Araku'])
 assert.deepEqual(addHomeQuery(['Araku'],'private note'),['Araku'])
})
test('home history saves query only and supports scoped removal without touching unrelated browser data',()=>{
 const values=new Map<string,string>([[RECENT_SEARCH_KEY,'["q=Araku&budget=5000","q=Hyderabad"]'],['unrelated','keep']])
 const events=new EventTarget()
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(key:string)=>values.get(key)||null,setItem:(key:string,value:string)=>values.set(key,value),removeItem:(key:string)=>values.delete(key)}})
 Object.defineProperty(globalThis,'window',{configurable:true,value:events})
 try{
   const result=recordHomeQuery('Munnar')
   assert.deepEqual(result.queries,['Munnar','Araku','Hyderabad']);assert.equal(result.saved,true)
   assert.deepEqual(JSON.parse(values.get(RECENT_SEARCH_KEY)!),['q=Munnar','q=Araku','q=Hyderabad'])
   assert.deepEqual(removeHomeQuery('Araku').queries,['Munnar','Hyderabad'])
   assert.equal(values.get('unrelated'),'keep')
 }finally{Reflect.deleteProperty(globalThis,'localStorage');Reflect.deleteProperty(globalThis,'window')}
})
