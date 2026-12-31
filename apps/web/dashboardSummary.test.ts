import test from 'node:test'
import assert from 'node:assert/strict'
import {draftSummary,bookingSummary,joinSummary,staffSummary,staffRoles} from './src/features/dashboardSummary'
const id='deadbeef-0000-4000-8000-0123456789ab'
test('customer overview distinguishes drafts, simulated records and real demo holds without claiming completion',()=>{
 assert.deepEqual(draftSummary([], '2027-01-01'),{count:0,next:null})
 assert.equal(draftSummary([{id,date:'2026-12-01',destination:'Araku',travelers:1}],'2027-01-01')?.next,null)
 assert.equal(draftSummary([{id,date:'2027-02-01',destination:'Araku',travelers:2}],'2027-01-01')?.next?.title,'Araku')
 assert.deepEqual(bookingSummary([{id,title:'Trip',date:'2027-01-21',status:'simulated_cancelled'}]),{count:1,active:0,cancelled:1,latest:{id,title:'Trip',date:'2027-01-21',status:'simulated_cancelled'}})
 const now=Date.parse('2027-01-01T00:00:00Z'),row={id,seats:1,held_until:'2027-01-01T00:10:00Z',state:'Filling up',reservation:'Held'}
 assert.equal(joinSummary([row],now)?.held,1)
 assert.equal(joinSummary([row],now+20*60*1000)?.held,0)
 assert.deepEqual(joinSummary([{...row,state:'Confirmed',reservation:'Reserved'}],now),{count:1,held:0,reserved:1,confirmed:1})
 assert.equal(bookingSummary([{id,title:'Trip',date:'2027-01-01',status:'completed'}]),null)
 assert.equal(draftSummary({error:'unavailable'}, '2027-01-01'),null)
})
test('each staff role only summarizes authorized status types; malformed data is unavailable not zero',()=>{
 assert.equal(staffSummary('admin',[{decision:null}])?.metrics[1].value,'1')
 assert.equal(staffSummary('partner',[{status:'draft'},{status:'submitted'}])?.metrics[2].value,'1')
 assert.equal(staffSummary('marketing',[{status:'draft'},{status:'ready-for-local-review'}])?.metrics[2].value,'1')
 assert.equal(staffSummary('finance',{from:'2027-01-01',to:'2027-01-30',records:'3',active:'2',cancelled:'1'})?.metrics[0].value,'3')
 assert.equal(staffSummary('finance',{from:'2027-01-01',to:'2027-01-30',records:'3',active:'3',cancelled:'1'}),null)
 assert.equal(staffSummary('ops',[{itinerary:true,transport:true,accommodation:false}])?.metrics[1].value,'0')
 assert.equal(staffSummary('support',[{mine:true},{mine:false}])?.metrics[1].value,'1')
 for(const role of Object.keys(staffRoles) as (keyof typeof staffRoles)[]){
  assert.ok(staffRoles[role].statusPath.startsWith('/auth/workspace/'))
  assert.ok(staffRoles[role].tasks.every(t=>t.href.startsWith('/workspace/'+role+'/')))
  assert.equal(staffSummary(role,{unavailable:true}),null)
 }
})