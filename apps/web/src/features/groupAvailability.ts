/** Public inventory only: temporary holds consume availability but never confirm a departure. */
export type OccupancyLabel='Open for booking'|'Accepting travellers'|'Filling up'|'Few seats left'|'Fully booked'
export type AvailabilityLabel=OccupancyLabel|'Temporarily unavailable'|'Cancelled'|'Closed'|'Availability unavailable'
export interface GroupInventory {capacity:number;booked:number;held:number;remaining:number;state:string}
export function groupAvailability(row:GroupInventory){
 const validInventory=[row.capacity,row.booked,row.held,row.remaining].every(Number.isSafeInteger)
   &&row.capacity>0&&row.booked>=0&&row.held>=0&&row.remaining>=0
   &&row.booked+row.held+row.remaining===row.capacity
 const stateKnown=['Filling up','Confirmed','Cancelled','Completed'].includes(row.state)
 // Use the exact ratio, and never label a non-full batch as fully booked.
 const percent=validInventory?row.booked*100/row.capacity:null
 const occupancy:OccupancyLabel|null=percent===null?null:percent===0?'Open for booking':percent<=40?'Accepting travellers':percent<=75?'Filling up':percent<100?'Few seats left':'Fully booked'
 const operational=row.state==='Filling up'?'Awaiting full-batch confirmation':row.state==='Confirmed'?'Demo departure confirmed':row.state==='Cancelled'?'Departure cancelled':row.state==='Completed'?'Demo departure completed':'Departure status unavailable'
 let availability:AvailabilityLabel
 if(!validInventory||!stateKnown)availability='Availability unavailable'
 else if(row.state==='Cancelled')availability='Cancelled'
 else if(row.state==='Completed')availability='Closed'
 else if(row.booked===row.capacity)availability='Fully booked'
 else if(row.state!=='Filling up')availability='Closed'
 else if(row.remaining===0)availability='Temporarily unavailable'
 else availability=occupancy!
 return {validInventory,percent,occupancy,availability,operational,
  canHold:validInventory&&row.state==='Filling up'&&row.remaining>0&&row.booked<row.capacity}
}
const checkedFormat=new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit',second:'2-digit',timeZone:'Asia/Kolkata'})
export function availabilityCheckedLabel(value:number|null){
 return value===null||!Number.isFinite(value)?null:checkedFormat.format(new Date(value))+' IST'
}