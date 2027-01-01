import type {Inbox,Notice} from '../../../../contracts/inbox'
export const noticeLabels:Record<Notice['kind'],string>={
 booking_created:'Demo booking created',booking_cancelled:'Demo booking cancelled',
 hold_created:'Temporary demo hold created',hold_released:'Demo seats released',
 test_captured:'Test payment capture recorded',test_review:'Test capture flagged for review',
 review_requested:'Simulated cancellation review requested',exception_seen:'Test capture exception acknowledged',
 cancel_accepted:'Simulated cancellation accepted',cancel_declined:'Simulated cancellation request declined',
 group_held:'Shared-trip demo seats held',group_reserved:'Shared-trip demo reservation recorded',
 group_cancelled:'Your shared-trip reservation cancelled',group_confirmed:'Shared-trip batch confirmed in demo',
 group_completed:'Shared-trip batch completed in demo',group_batch_cancelled:'Shared-trip batch cancelled in demo',
 group_expired:'Shared-trip demo seat hold expired',
 waitlist_available:'Demo waitlist seats were available',
}
export function isWaitlistNotice(item:Notice){return item.kind==='waitlist_available'}
export function isGroupNotice(item:Notice){return item.kind.startsWith('group_')||isWaitlistNotice(item)}
export function noticeDestination(item:Notice){
 return isWaitlistNotice(item)?{url:'/group-departures#my-waitlist',label:'Check my waitlist'}:isGroupNotice(item)?{url:'/group-departures#my-reservations',label:'View my trip reservations'}:item.booking?{url:'/bookings?id='+encodeURIComponent(item.booking),label:'View demo booking'}:{url:'/holds',label:'View holds'}
}
export function nextNoticeCursor(page:Inbox|undefined,history:readonly string[]):string|null{
 const cursor=page?.items.at(-1)?.id
 return page?.more&&cursor&&!history.includes(cursor)?cursor:null
}
