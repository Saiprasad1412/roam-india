import test from 'node:test'
import assert from 'node:assert/strict'
import {noticeLabels,noticeDestination,isGroupNotice,nextNoticeCursor} from './src/features/notificationDisplay'
import type {Notice} from '../../contracts/inbox'
const id='deadbeef-0000-4000-8000-0123456789ab'
const base={id,booking:null,recorded_at:'2027-01-01T00:00:00Z',imported:false,read_at:null}
test('all group notice kinds have truthful labels and a known private reservations route',()=>{
 for(const kind of ['group_held','group_reserved','group_cancelled','group_confirmed','group_completed','group_batch_cancelled','group_expired'] as const){
  const item:Notice={...base,kind,group_reservation:id}
  assert.ok(noticeLabels[kind])
  assert.equal(isGroupNotice(item),true)
  assert.equal(noticeDestination(item).url,'/group-departures#my-reservations')
 }
 assert.equal(noticeDestination({...base,kind:'hold_created'}).url,'/holds')
 assert.equal(noticeDestination({...base,kind:'booking_created',booking:id}).url,'/bookings?id='+id)
})
test('next page requires a nonempty unique cursor and never loops on current history',()=>{
 const page={items:[{...base,kind:'hold_created' as const}],more:true,unread:1}
 assert.equal(nextNoticeCursor(page,[]),id)
 assert.equal(nextNoticeCursor(page,[id]),null)
 assert.equal(nextNoticeCursor({...page,items:[]},[]),null)
 assert.equal(nextNoticeCursor({...page,more:false},[]),null)
})

test('waitlist observation points to owner waitlist and is explicitly historical',()=>{
 const item:Notice={...base,kind:'waitlist_available',waitlist_id:id}
 assert.ok(noticeLabels[item.kind].includes('were available'))
 assert.equal(isGroupNotice(item),true)
 assert.deepEqual(noticeDestination(item),{url:'/group-departures#my-waitlist',label:'Check my waitlist'})
})
