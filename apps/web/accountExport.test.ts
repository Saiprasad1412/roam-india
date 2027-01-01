import test from 'node:test'
import assert from 'node:assert/strict'
import {projectProfile,projectSection,readOwnerExport,exportSections} from './src/features/accountExport'
import {customerReturn} from './src/lib/customerNavigation'
const id='deadbeef-0000-4000-8000-0123456789ab'
const profile={id,role:'customer',name:'Demo',email:'demo@example.invalid',password_hash:'NO',session:'NO'}
test('minimizes explicit fields; malformed and foreign roles rejected',()=>{
 assert.deepEqual(projectProfile(profile),{id,name:'Demo',email:'demo@example.invalid'})
 assert.equal(projectProfile({...profile,role:'admin'}),null)
 assert.equal(projectSection('trips',[{id,notes:'NO'}]),null)
 const support={id,category:'Account',booking_id:null,status:'open',created_at:'2027-01-01T00:00:00Z',updated_at:'2027-01-01T00:00:00Z',subject:'NO',messages:['NO']}
 assert(!JSON.stringify(projectSection('support',[support])).includes('NO'))
 assert.equal(projectSection('support',Array(501).fill(support))?.truncated,true)
})
test('only one fixed GET; mismatched identity or malformed/missing sections abort',async()=>{
 const sections=Object.fromEntries(exportSections.map(s=>[s,{records:[],truncated:false}]))
 let count=0
 const make=(payload:unknown,status=200)=>async(input:RequestInfo|URL,init?:RequestInit)=>{
  count++;assert.equal(String(input),'/api/auth/account-summary');assert.equal(init?.method,'GET');assert.equal(init?.credentials,'same-origin');assert.equal(init?.cache,'no-store')
  return Response.json(payload,{status})
 }
 const data=await readOwnerExport(id,new AbortController().signal,make({profile,sections}) as typeof fetch)
 assert.equal(count,1);assert.deepEqual(Object.keys(data.sections),exportSections);assert(!JSON.stringify(data).includes('NO'))
 await assert.rejects(readOwnerExport(id,new AbortController().signal,make({},503) as typeof fetch),/unavailable/)
 await assert.rejects(readOwnerExport(id,new AbortController().signal,make({profile:{...profile,id:id.replace(/b$/,'c')},sections}) as typeof fetch),/session/)
 await assert.rejects(readOwnerExport(id,new AbortController().signal,make({profile,sections:{}}) as typeof fetch),/unavailable/)
})
test('privacy exact login return, arbitrary paths rejected',()=>{
 assert.equal(customerReturn('?returnTo=%2Faccount%2Fprivacy'),'/account/privacy')
 assert.equal(customerReturn('?returnTo=%2Faccount%2Fprivacy%3Fnext%3D%2F%2Fevil.invalid'),'/account')
})

test('canonical public package filters survive sign-in without accepting arbitrary or duplicate return controls',()=>{
 const ret=(path:string)=>customerReturn('?returnTo='+encodeURIComponent(path))
 assert.equal(ret('/packages?days=long-weekend&activity=hike'),'/packages?days=long-weekend&activity=hike')
 assert.equal(ret('/packages?activity=canoe&region=Kerala'),'/packages?region=Kerala&activity=canoe')
 for(const path of ['/packages?next=//evil.invalid','/packages?days=long-weekend&days=4','/packages?activity=invalid','/packages?budget=1e3','/packages?activity=hike#external'])assert.equal(ret(path),'/account')
})
test('limited trip export projects validated planning scalars but never private origin, addresses or arbitrary notes',()=>{
 const trip={id,slug:null,title:null,date:'2027-04-01',travelers:4,price:null,estimate:null,room_occupancy:2,room_count:2,vehicle_type:'suv',vehicle_count:1,pickup_preference:'door',return_preference:'route',budget_target:50000,originCity:'DO_NOT_EXPORT',notes:'DO_NOT_EXPORT'}
 const report=projectSection('trips',[trip])!
 assert.equal(report.records[0].room_count,2)
 assert.equal(report.records[0].vehicle_type,'suv')
 assert.ok(!JSON.stringify(report).includes('DO_NOT_EXPORT'))
 assert.equal(projectSection('trips',[{...trip,vehicle_type:'fake'}]),null)
 assert.equal(projectSection('trips',[{...trip,budget_target:Infinity}]),null)
})
