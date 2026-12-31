const timezone='Asia/Kolkata'
export function departureDate(value:string){
 const date=new Date(value+'T00:00:00+05:30')
 if(Number.isNaN(date.valueOf()))return {day:'—',month:'Date unavailable',weekday:'',full:'Date unavailable'}
 return {
   day:new Intl.DateTimeFormat('en-IN',{day:'2-digit',timeZone:timezone}).format(date),
   month:new Intl.DateTimeFormat('en-IN',{month:'short',year:'numeric',timeZone:timezone}).format(date),
   weekday:new Intl.DateTimeFormat('en-IN',{weekday:'long',timeZone:timezone}).format(date),
   full:new Intl.DateTimeFormat('en-IN',{weekday:'short',day:'numeric',month:'long',year:'numeric',timeZone:timezone}).format(date)
 }
}
export const maxHoldSeats=(remaining:number)=>Number.isSafeInteger(remaining)?Math.max(0,Math.min(12,remaining)):0
export const canHoldSeats=(remaining:number,quantity:number)=>Number.isSafeInteger(quantity)&&quantity>=1&&quantity<=maxHoldSeats(remaining)
export function availabilityLabel(remaining:number){
 if(maxHoldSeats(remaining)===0)return 'Unavailable'
 if(remaining<=3)return 'Limited seats'
 return 'Available'
}
export function seatSelectionPercent(remaining:number,quantity:number){
 if(!canHoldSeats(remaining,quantity))return 0
 return Math.min(100,(quantity/remaining)*100)
}export function holdTimeRemaining(expires:string,now:number){
 const ms=Date.parse(expires)-now
 if(!Number.isFinite(ms)||ms<=0)return null
 const sec=Math.ceil(ms/1000)
 return `${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}`
}
