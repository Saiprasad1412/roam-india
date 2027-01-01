export interface Notice {
  id:string
  kind:'booking_created'|'booking_cancelled'|'hold_created'|'hold_released'|'test_captured'|'test_review'|
    'review_requested'|'exception_seen'|'cancel_accepted'|'cancel_declined'|
    'group_held'|'group_reserved'|'group_cancelled'|'group_confirmed'|'group_completed'|'group_batch_cancelled'|'group_expired'|'waitlist_available'
  booking:string|null
  group_reservation?:string|null
  waitlist_id?:string|null
  recorded_at:string
  imported:boolean
  read_at:string|null
}
export interface Inbox {items:Notice[],more:boolean,unread:number}
