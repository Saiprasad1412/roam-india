import test from 'node:test'
import assert from 'node:assert/strict'
import {recordsText} from './src/features/recordsLocale'
import {noticeLabels,noticeDestination} from './src/features/notificationDisplay'
import {costCategories,splitKnownSubtotal,tripCost} from './src/features/tripCost'
const telugu=/[\u0C00-\u0C7F]/
test('customer-facing safety warnings translate to genuine Telugu and preserve the original English',()=>{
 for(const label of [
  'No real charge or supplier reservation. Use only fictional information.',
  'Local simulation only. No refund, money movement or supplier contact.',
  'Simulated / no reservation / no charge',
  'I understand this is a simulated booking, no payment or real reservation is made, and cancellation follows the',
  'Cancellation and refund review requested. Any allocated seats remain held.',
  'This catalogue is a demonstration. The estimates, holds and records do not reserve real travel, charge money or confirm pickup or accommodation.',
  'Check the rating and remove unsupported characters or private details.',
  'Split a fictional trip cost into monthly savings goals before travel. This is not an EMI offer. No credit, booking or collection is arranged.',
  'Unknown costs are not assumed to be zero. Taxes and doorstep pickup may require a separate quote. No final payable amount is available in this preview.'
 ]){assert.match(recordsText(label,'te'),telugu);assert.equal(recordsText(label,'en'),label)}
})
test('existing notice labels and navigation display text translate without altering notice routes or IDs',()=>{
 for(const label of Object.values(noticeLabels))assert.match(recordsText(label,'te'),telugu,label)
 const item={id:'deadbeef-0000-4000-8000-0123456789ab',booking:null,kind:'group_reserved' as const,group_reservation:'deadbeef-0000-4000-8000-0123456789ab',recorded_at:'2027-01-01T00:00:00Z',imported:false,read_at:null}
 const before=noticeDestination(item)
 assert.match(recordsText(before.label,'te'),telugu)
 assert.equal(noticeDestination(item).url,before.url)
})
test('presentation lookup never mutates unknown labels, record identifiers, provider titles, or currency text',()=>{
 for(const value of ['constructor','toString','deadbeef-0000-4000-8000-0123456789ab','Gokarna & coastal Karnataka','₹1,29,900',''])assert.equal(recordsText(value,'te'),value)
 assert.equal(recordsText('Loading test records…','en'),'Loading test records…')
 assert.match(recordsText('Loading test records…','te'),telugu)
})
test('cost calculator category labels translate while integer pricing/allocation is unchanged',()=>{
 for(const label of costCategories)assert.match(recordsText(label,'te'),telugu,label)
 assert.deepEqual(splitKnownSubtotal(100,3),[34,33,33])
 assert.equal(tripCost(0,['100','','','','','','',''])?.total,100)
})
