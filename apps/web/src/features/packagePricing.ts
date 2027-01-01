import type { TourTier, Tour, TierOffer, MealChoice } from '../../../../contracts/catalog'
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

export type {MealChoice} from '../../../../contracts/catalog'
/** Demo planning allowances per adult/day, mirrored by migration 042. */
export function packageMealExtra(tier:TourTier,days:number){
 return Number.isSafeInteger(days)&&days>0?(tier==='Comfort'?600:tier==='Luxury'?900:0)*days:0
}
export function packageMealPrice(offer:TierOffer|undefined,tier:TourTier,meal:MealChoice,days:number):number|null{
 if(!offer||!Number.isSafeInteger(offer.price)||offer.price<1||!Number.isSafeInteger(days)||days<1||!['included','self-arranged'].includes(meal)||tier==='Essential'&&meal!=='included')return null
 return offer.price+(meal==='included'?packageMealExtra(tier,days):0)
}
export function packagePriceRange(tour:Tour):{min:number,max:number}{
 if(tour.price_range&&Number.isSafeInteger(tour.price_range.min)&&Number.isSafeInteger(tour.price_range.max)&&tour.price_range.min>0&&tour.price_range.max>=tour.price_range.min)return tour.price_range
 const values=[tour.price]
 for(const tier of ['Essential','Comfort','Luxury'] as const){
  const offer=tour.tiers?.[tier]
  if(offer){values.push(offer.price);const full=packageMealPrice(offer,tier,'included',tour.days);if(full!==null)values.push(full)}
 }
 return {min:Math.min(...values),max:Math.max(...values)}
}
export const packageMealChoice=(tier:TourTier|null,value:unknown):MealChoice|null=>tier==='Essential'?'included':tier==='Comfort'||tier==='Luxury'?value==='included'?'included':'self-arranged':null
