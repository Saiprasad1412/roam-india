import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeGuestWishlist,nextGuestWishlist,removeConfirmedGuestWishlist,readGuestWishlist,writeGuestWishlist,syncGuestWishlist,GUEST_WISHLIST_EVENT } from './src/lib/guestWishlist'
import {safeGuestHandoff} from './src/lib/guestPlanHandoff'
import {customerReturn} from './src/lib/customerNavigation'
import type {PlanInput} from '../../contracts/trips'

test('guest shortlist stores only unique public catalogue slugs and merges without deleting private wishlist',()=>{
 const invalid=['coffee-walk','coffee-walk','//example.invalid','user@example.com','hello world','..','coorg-tour',false,{slug:'other'}]
 assert.deepEqual(normalizeGuestWishlist(invalid),['coffee-walk','coorg-tour'])
 assert.deepEqual(nextGuestWishlist(['coffee-walk'],'coorg-tour',true),['coffee-walk','coorg-tour'])
 assert.deepEqual(nextGuestWishlist(['coffee-walk','coorg-tour'],'coffee-walk',false),['coorg-tour'])
 assert.deepEqual(removeConfirmedGuestWishlist(['coffee-walk','coorg-tour','another-tour'],['coffee-walk']),['coorg-tour','another-tour'])
})
test('guest merge is add-only, keeps existing server saves, and retains failed public slugs for later retry',async()=>{
 const data=new Map<string,string>(), events=new EventTarget()
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
 getItem:(key:string)=>data.get(key)||null,setItem:(key:string,value:string)=>data.set(key,value),removeItem:(key:string)=>data.delete(key)
 }})
 Object.defineProperty(globalThis,'window',{configurable:true,value:events})
 let emitted=0;events.addEventListener(GUEST_WISHLIST_EVENT,()=>emitted++)
 try{
  assert.equal(writeGuestWishlist(['coffee-walk','coorg-tour','not-found']),true)
  const server=['private-saved-tour','coffee-walk']
  const calls:{slug:string;saved:boolean}[]=[]
  const mock=(async(_url:unknown,init?:RequestInit)=>{
   if(init?.method==='POST'){
    const body=JSON.parse(String(init.body));calls.push(body)
    if(body.slug==='not-found')return new Response('Unavailable',{status:404})
    server.push(body.slug)
   }
   return Response.json(server.map(slug=>({slug})))
  }) as typeof fetch
  const result=await syncGuestWishlist(mock)
  assert.deepEqual(calls,[{slug:'coorg-tour',saved:true},{slug:'not-found',saved:true}])
  assert.deepEqual(server,['private-saved-tour','coffee-walk','coorg-tour'])
  assert.deepEqual(result,{added:1,remaining:1})
  assert.deepEqual(readGuestWishlist(),['not-found'])
  assert.ok(emitted>=2)
 }finally{Reflect.deleteProperty(globalThis,'localStorage');Reflect.deleteProperty(globalThis,'window')}
})
test('temporary guest plan excludes all notes, exact address, arbitrary stops and identities',()=>{
 const plan:PlanInput={destination:'my home',slug:null,tier:null,date:'2027-03-04',travelers:4,stay:'Hotel',meals:'Vegan',transport:'Private',notes:'unique secret note',custom_days:3,custom_stops:['Hyderabad','42 My Private Address','Munnar'],origin_city:'My private address',custom_services:['stay'],transfer_band:'regional'}
 const now=123456789
 const result=safeGuestHandoff(plan,'/customize',now)!
 assert.ok(result)
 assert.deepEqual(result.custom_stops,['Hyderabad','','Munnar'])
 assert.deepEqual(result.custom_services,['stay'])
 assert.equal(result.expires,now+1800000)
 assert.equal(result.needsReview,true)
 assert.ok(!JSON.stringify(result).includes('private address'))
 assert.ok(!JSON.stringify(result).includes('secret note'))
 assert.ok(!('notes' in result)&&!('origin_city' in result)&&!('destination' in result))
 assert.equal(safeGuestHandoff(plan,'//evil.test'),null)
 assert.equal(safeGuestHandoff(plan,'/customize?id=deadbeef-0000-4000-8000-0123456789ab'),null)
})
test('return destinations preserve exact pricing context, reject arbitrary or forged URLs',()=>{
 const slug='coffee-walk',id='deadbeef-0000-4000-8000-0123456789ab'
 for(const path of ['/customize?package='+slug+'&tier=Comfort&start=door&travelers=4&meal=included','/customize?package='+slug+'&tier=Comfort&start=door&travelers=4','/packages/'+slug+'?tier=Luxury&travelers=4&departure='+id+'#departures'])
  assert.equal(customerReturn('?returnTo='+encodeURIComponent(path)),path)
 for(const path of ['/customize?package='+slug+'&tier=Comfort&travelers=13','/packages/'+slug+'?tier=Luxury&travelers=4&departure='+id+'#other','/packages/'+slug+'?tier=Luxury&travelers=4&departure='+id+'&next=//evil.test#departures'])
  assert.equal(customerReturn('?returnTo='+encodeURIComponent(path)),'/account')
})
test('meal choice survives only a valid public package handoff',()=>{
 const plan:PlanInput={destination:'Araku',slug:'coffee-walk',tier:'Comfort',meal_option:'included',date:'2027-03-04',travelers:2,stay:'Flexible',meals:'Flexible',transport:'Flexible',origin_city:'private',start_mode:'door',transfer_band:'unknown'}
 const path='/customize?package=coffee-walk&tier=Comfort&start=door&travelers=2&meal=included'
 assert.equal(safeGuestHandoff(plan,path)?.meal_option,'included')
 assert.equal(safeGuestHandoff({...plan,slug:null,tier:null},'/customize')?.meal_option,null)
 assert.equal(safeGuestHandoff({...plan,tier:'Essential',meal_option:'self-arranged'},path)?.meal_option,'included')
 assert.equal(customerReturn('?returnTo='+encodeURIComponent(path.replace('included','forged'))),'/account')
})

test('direct package checkout guest return carries only canonical public selection',()=>{
 const path='/checkout?package=coffee-walk&tier=Comfort&meal=included&travelers=2&date=2027-03-04'
 assert.equal(customerReturn('?returnTo='+encodeURIComponent(path)),path)
 for(const bad of [path+'&name=private',path.replace('2&date','13&date'),path.replace('included','fake'),path+'&next=https://example.invalid'])assert.equal(customerReturn('?returnTo='+encodeURIComponent(bad)),'/account')
})
