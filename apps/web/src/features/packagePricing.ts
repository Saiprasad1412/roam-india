import type { TourTier } from '../../../../contracts/catalog'
export const MAX_TRAVELLERS=12
export const validTravellers=(value:unknown):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=1&&value<=MAX_TRAVELLERS
export function packageEstimate(perPerson:unknown,travellers:unknown){
 if(typeof perPerson!=='number'||!Number.isSafeInteger(perPerson)||perPerson<1||!validTravellers(travellers)||!Number.isSafeInteger(perPerson*travellers))return null
 return {perPerson,travellers,subtotal:perPerson*travellers}
}
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/
export function restoredPackageSelection(query:Record<string,string|string[]|undefined>){
 const tier:TourTier=query.tier==='Comfort'||query.tier==='Luxury'?query.tier:'Essential'
 const n=typeof query.travelers==='string'&&/^([1-9]|1[0-2])$/.test(query.travelers)?Number(query.travelers):1
 const departure=typeof query.departure==='string'&&uuid.test(query.departure)?query.departure:undefined
 return {tier,travellers:n,departure}
}
export function packageReturnPath(slug:string,tier:TourTier,travellers:number,departure?:string){
 const path='/packages/'+slug
 if(!/^[a-z0-9][a-z0-9-]{0,79}$/.test(slug)||!validTravellers(travellers)||!['Essential','Comfort','Luxury'].includes(tier))return '/packages'
 const query=new URLSearchParams({tier,travelers:String(travellers)})
 if(departure&&uuid.test(departure))query.set('departure',departure)
 return path+'?'+query+'#departures'
}
