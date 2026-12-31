import test from 'node:test'
import assert from 'node:assert/strict'
import type {SavedPackage} from '../../contracts/catalog'
import type {Service} from '../../contracts/services'
import {visibleWishlist,changedWishlistPrices,undoScopeMatches} from './src/features/wishlistView'
import {servicePlanHref,servicePlanPreference} from './src/lib/servicePlanPreference'
import {safeGuestHandoff} from './src/lib/guestPlanHandoff'
import {customerReturn} from './src/lib/customerNavigation'

const rows:SavedPackage[]=[
 {slug:'coffee-walk',title:'Araku Valley',region:'Andhra Pradesh',price:5999,days:3,pickup:'Visakhapatnam',saved_at:'2027-01-02'},
 {slug:'lake-cruise',title:'Backwaters',region:'Kerala',price:3500,days:2,pickup:'Alappuzha',saved_at:'2027-01-01'},
 {slug:'hill-trails',title:'Hill trails',region:'Andhra Pradesh',price:8000,days:4,pickup:'Visakhapatnam',saved_at:'2026-12-31'},
]
test('wishlist sorts and filters current saved catalogue rows without mutating server order',()=>{
 assert.deepEqual(visibleWishlist(rows,'Andhra Pradesh','','price-high',false).map(r=>r.slug),['hill-trails','coffee-walk'])
 assert.deepEqual(visibleWishlist(rows,'','2','shortest',false).map(r=>r.slug),['lake-cruise'])
 assert.deepEqual(visibleWishlist(rows,'','','price-low',false).map(r=>r.slug),['lake-cruise','coffee-walk','hill-trails'])
 assert.deepEqual(visibleWishlist(rows,'','','recent',true).map(r=>r.slug),['hill-trails','lake-cruise','coffee-walk'])
 assert.equal(rows[0].slug,'coffee-walk')
})
test('updated-price indicator requires an actual previous rate; undo stays in its original guest/account scope',()=>{
 assert.deepEqual(changedWishlistPrices(rows,[{...rows[0],price:6500},rows[1]]),{'coffee-walk':5999})
 assert.deepEqual(changedWishlistPrices([],rows),{})
 assert.equal(undoScopeMatches('guest','guest'),true)
 assert.equal(undoScopeMatches('ready','guest'),false)
 assert.equal(undoScopeMatches('guest','ready'),false)
 assert.equal(undoScopeMatches('ready','error'),false)
})
const service:Service={slug:'araku-hotels',destination:'araku',place:'Araku Valley',region:'Andhra Pradesh',kind:'hotels',label:'Fictional lodge',locality:'Araku Valley',summary:'Planning listing',price:1999,currency:'INR',unit:'room per night',inclusions:'Lodging',exclusions:'Taxes',provider:'Fictional operator',demo:true}
test('only valid published service types prefill an existing location and a generic estimate category, never a provider price',()=>{
 for(const [kind,expected] of [['hotels','stay'],['restaurants','meals'],['transport','transport'],['guides','activities']] as const){
  const result=servicePlanPreference({...service,kind})!
  assert.deepEqual(result,{slug:'araku-hotels',stop:'Araku Valley',category:expected,label:'Fictional lodge'})
  assert.equal('price' in result,false)
  assert.equal('provider' in result,false)
  assert.equal(servicePlanHref({...service,kind}),'/customize?service=araku-hotels')
 }
 assert.equal(servicePlanPreference({...service,slug:'../account'}),null)
 assert.equal(servicePlanPreference({...service,place:'Private apartment'}),null)
})
test('service preference handoff remains within validated public customize route and does not retain private notes',()=>{
 const path='/customize?service=araku-hotels'
 assert.equal(customerReturn('?returnTo='+encodeURIComponent(path)),path)
 assert.equal(customerReturn('?returnTo='+encodeURIComponent(path+'&next=//evil.test')),'/account')
 const data=safeGuestHandoff({destination:'Araku Valley',slug:null,tier:null,date:'2027-03-04',travelers:2,stay:'Flexible',meals:'Flexible',transport:'Flexible',notes:'private note',custom_days:3,custom_stops:['Araku Valley'],custom_services:['stay']},path,123456)!
 assert.equal(data.path,path)
 assert.deepEqual(data.custom_services,['stay'])
 assert.ok(!('notes' in data))
})