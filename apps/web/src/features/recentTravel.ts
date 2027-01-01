import {destinationGuides,regions} from './destinationGuide'
import {packageSearchQuery,parsePackageSearch,type SearchState} from './packageSearch'
import {PUBLIC_TRIP_STOPS} from '../lib/guestPlanHandoff'
import {validGuestSlug} from '../lib/guestWishlist'

export const RECENT_SEARCH_KEY='roam:recent-searches:v1'
export const RECENT_VIEW_KEY='roam:recently-viewed:v1'
export const RECENT_TRAVEL_EVENT='roam:recent-travel-change'
export const RECENT_LIMIT=6

// Exact public catalogue terms only. Free-text queries may contain private notes:
// do not store arbitrary query text, phone numbers, addresses or identifiers.
const publicTerms=[
 ...PUBLIC_TRIP_STOPS,...regions,
 'Araku','Gokarna','Alappuzha','Munnar','Visakhapatnam','Vizag','Kodagu',
 'Charminar','Borra Caves','Om Beach','Malpe Beach','Murudeshwar','Udupi',
 'Mysuru Palace','Meenakshi Temple','Mattupetty Dam','Ramanathaswamy Temple',
 'Dhanushkodi','Warangal Fort','Kodaikanal Lake','Kailasagiri',
 ...Object.values(destinationGuides).flatMap(guide=>guide.highlights.map(highlight=>highlight.title))
]
export const PUBLIC_SEARCH_TERMS:readonly string[]=Object.freeze([...new Map(publicTerms.map(term=>[term.toLowerCase(),term])).values()])
const terms=new Map(PUBLIC_SEARCH_TERMS.map(term=>[term.toLowerCase(),term]))
const starts=new Map(PUBLIC_TRIP_STOPS.map(stop=>[stop.toLowerCase(),stop]))
const destinations=new Set(Object.keys(destinationGuides))
const keys=['q','destination','region','pickup','date','flex','days','budget','sort','theme','activity']

export function canonicalRecentSearch(state:SearchState,now=Date.now(),publishedStarts?:readonly string[]):string|null{
 const c=parsePackageSearch(packageSearchQuery(state),now).criteria
 const original=state.criteria
 if(c.date!==original.date||c.flex!==original.flex||c.q!==original.q.trim()||c.pickup!==original.pickup.trim())return null
 const publicQuery=c.q?terms.get(c.q.toLowerCase()):''
 const publicPickup=c.pickup?starts.get(c.pickup.toLowerCase()):''
 if(c.q&&!publicQuery||c.pickup&&!publicPickup||c.destination&&!destinations.has(c.destination))return null
 if(c.pickup&&publishedStarts&&!publishedStarts.some(city=>city.toLowerCase()===c.pickup.toLowerCase()))return null
 const safe={...c,q:publicQuery||'',pickup:publicPickup||''}
 if(!Object.entries(safe).some(([key,value])=>key!=='sort'&&Boolean(value)))return null
 return packageSearchQuery({criteria:safe,page:1}).toString()
}
function normalizeRecentSearch(value:unknown,now:number):string|null{
 if(typeof value!=='string'||value.length>500)return null
 const params=new URLSearchParams(value)
 if([...params.keys()].some(k=>!keys.includes(k)||params.getAll(k).length!==1))return null
 const state=parsePackageSearch(params,now)
 // Reject invalid stored date and any corrupted option instead of silently broadening.
 for(const key of keys){
  const original=params.get(key)
  if(original&&!state.criteria[key as keyof typeof state.criteria])return null
 }
 return canonicalRecentSearch(state,now)
}
export function normalizeRecentSearches(value:unknown,now=Date.now()):string[]{
 if(!Array.isArray(value))return []
 const accepted=value.slice(0,40).map(item=>normalizeRecentSearch(item,now)).filter((item):item is string=>item!==null)
 return [...new Set(accepted)].slice(0,RECENT_LIMIT)
}
export function addRecentSearch(history:unknown,state:SearchState,now=Date.now(),publishedStarts?:readonly string[]):string[]{
 const clean=normalizeRecentSearches(history,now), entry=canonicalRecentSearch(state,now,publishedStarts)
 return entry?[entry,...clean.filter(item=>item!==entry)].slice(0,RECENT_LIMIT):clean
}
export function normalizeRecentViews(value:unknown):string[]{
 return Array.isArray(value)?[...new Set(value.slice(0,40).filter(validGuestSlug))].slice(0,RECENT_LIMIT):[]
}
export function addRecentView(history:unknown,publicSlug:string):string[]{
 const clean=normalizeRecentViews(history)
 return validGuestSlug(publicSlug)?[publicSlug,...clean.filter(slug=>slug!==publicSlug)].slice(0,RECENT_LIMIT):clean
}
function read(key:string):unknown{
 try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return []}
}
function write(key:string,value:string[]):boolean{
 try{
  if(value.length)localStorage.setItem(key,JSON.stringify(value))
  else localStorage.removeItem(key)
  window.dispatchEvent(new Event(RECENT_TRAVEL_EVENT))
  return true
 }catch{return false}
}
export function readRecentSearches(){return normalizeRecentSearches(read(RECENT_SEARCH_KEY))}
export function recordRecentSearch(state:SearchState,publishedStarts?:readonly string[]){
 const previous=readRecentSearches(),next=addRecentSearch(previous,state,Date.now(),publishedStarts)
 if(JSON.stringify(previous)===JSON.stringify(next))return previous
 write(RECENT_SEARCH_KEY,next)
 return next
}
export function clearRecentSearches(){return write(RECENT_SEARCH_KEY,[])}
export function readRecentViews(){return normalizeRecentViews(read(RECENT_VIEW_KEY))}
export function recordRecentView(publicSlug:string){
 const next=addRecentView(read(RECENT_VIEW_KEY),publicSlug)
 write(RECENT_VIEW_KEY,next)
 return next
}
export function clearRecentViews(){return write(RECENT_VIEW_KEY,[])}
// Home search is query-only. Older local filter history is read solely for
// exact allowlisted public place names, never for dates, budgets or free text.
export function canonicalHomeQuery(query:unknown):string|null{
 if(typeof query!=='string'||query.length>100||/[\u0000-\u001f]/.test(query))return null
 return terms.get(query.trim().toLowerCase())??null
}
export function homeRecentQueries(value:unknown):string[]{
 if(!Array.isArray(value))return []
 const entries=value.slice(0,40).flatMap(entry=>{
   if(typeof entry!=='string'||entry.length>500)return []
   const params=new URLSearchParams(entry)
   if(params.getAll('q').length!==1||[...params.keys()].some(key=>!keys.includes(key)||params.getAll(key).length!==1))return []
   const query=canonicalHomeQuery(params.get('q'))
   return query?[query]:[]
 })
 return [...new Set(entries)].slice(0,RECENT_LIMIT)
}
export function addHomeQuery(history:string[],query:unknown){
 const normalized=canonicalHomeQuery(query)
 return normalized?[normalized,...history.filter(item=>item!==normalized)].slice(0,RECENT_LIMIT):history
}
const encodeHomeQueries=(queries:string[])=>queries.map(q=>new URLSearchParams({q}).toString())
export function readHomeQueries(){return homeRecentQueries(read(RECENT_SEARCH_KEY))}
export function recordHomeQuery(query:unknown){
 const next=addHomeQuery(readHomeQueries(),query)
 return {queries:next,saved:write(RECENT_SEARCH_KEY,encodeHomeQueries(next))}
}
export function removeHomeQuery(query:string){
 const next=readHomeQueries().filter(item=>item!==query)
 return {queries:next,saved:write(RECENT_SEARCH_KEY,encodeHomeQueries(next))}
}
