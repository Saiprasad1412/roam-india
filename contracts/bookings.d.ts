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
  package_subtotal?:number
  transport_supplement?:number
  booking_contact?:{email:string;emailStatus:string;mobile:string;pickupPoint:string;dropPoint:string;diet:string;access:string;emergencyName:string;emergencyMobile:string}|null
  checkout_transport?:{vehicle:{label:string;count:number;capacity:number};pickup:{label:string;amount:number|null};drop:{label:string;amount:number|null};supplement:number|null}|null
  id:string
  status:'simulated'|'simulated_cancelled'
  created_at:string
  cancelled_at:string|null
}
