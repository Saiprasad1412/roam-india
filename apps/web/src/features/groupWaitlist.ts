import {groupAvailability,type GroupInventory} from './groupAvailability'
export const waitlistStatuses=['Waiting','Seats available','Closed','Removed','Date changed','Already held/reserved'] as const
export type WaitlistStatus=typeof waitlistStatuses[number]
export interface GroupWaitlistRow{id:string;departure_id:string;slug:string;title:string;date:string;seats:number;status:WaitlistStatus;remaining:number|null;next_route?:boolean;observed_departure?:string|null}
const uuid=(value:unknown):value is string=>typeof value==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(value)
export function waitlistLimit(row:GroupInventory){
 return groupAvailability(row).validInventory&&['Filling up','Confirmed'].includes(row.state)&&row.remaining===0?1:0
}
export function canJoinWaitlist(row:GroupInventory,quantity:number){
 const limit=waitlistLimit(row)
 return quantity===1&&limit===1
}
export function waitlistOpportunity(row:GroupInventory){return waitlistLimit(row)>0&&row.remaining<waitlistLimit(row)}
export function waitlistActive(status:WaitlistStatus){return status!=='Removed'}
export function parseWaitlist(value:unknown):GroupWaitlistRow[]|null{
 if(!Array.isArray(value))return null
 const rows:GroupWaitlistRow[]=[]
 for(const item of value){
  if(!item||typeof item!=='object'||!uuid(item.id)||!uuid(item.departure_id)||typeof item.slug!=='string'||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.slug)||item.slug.length>80||typeof item.title!=='string'||!item.title||item.title.length>200||
  typeof item.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(item.date)||!Number.isFinite(Date.parse(item.date))||
  !Number.isInteger(item.seats)||item.seats<1||item.seats>12||!waitlistStatuses.includes(item.status)||
  !(item.remaining===null||Number.isSafeInteger(item.remaining)&&item.remaining>=0))return null
  rows.push({id:item.id,departure_id:item.departure_id,slug:item.slug,title:item.title,date:item.date,seats:item.seats,status:item.status,remaining:item.remaining,...(typeof item.next_route==="boolean"?{next_route:item.next_route}:{}),...(item.observed_departure===null||uuid(item.observed_departure)?{observed_departure:item.observed_departure}:{})})
 }
 return [...new Map(rows.map(row=>[row.id,row])).values()]
}
export const waitlistMessage:Record<WaitlistStatus,string>={
 'Waiting':'Not enough demo seats at the last check. Refresh manually to check again.',
 'Seats available':'Enough demo seats at the last check. Open the departure, refresh, and manually hold seats if still available.',
 'Closed':'This demo batch is closed or no longer available.',
 'Removed':'You removed this request.',
 'Date changed':'The published date changed. Review the current departure before making a new request.',
 'Already held/reserved':'A hold or reservation already exists for this batch. Check your trip reservations.'
}


