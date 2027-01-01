import type {TourTier,TierOffer} from './catalog'
export interface Preview {
  draft:string
  tier?:TourTier|null
  tier_snapshot?:TierOffer|null
  revision:string
  title:string
  pickup:string
  date:string
  travelers:number
  price:number
  total:number
  currency:'INR'
}
export interface DemoBooking extends Preview {
  traveller_details?:{name:string;age:number}[]|null
  simulation_payment_id?:string|null
  id:string
  status:'simulated'|'simulated_cancelled'
  created_at:string
  cancelled_at:string|null
}

