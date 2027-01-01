import type { Tour, TourTier } from './catalog'

export interface Preferences {
  destination:string
  date:string
  days:number
  budget:number
  travelers:number
  region?:Tour['region']|''
  pickup?:string
  experience?:'coast'|'nature'|'heritage'|'food'|''
  companion?:'solo'|'couple'|'family'|'friends'|''
  tier?:TourTier|''
  flexibleDays?:0|1
}
export type Candidate = Pick<Tour,'slug'|'title'|'place'|'destination'|'price'|'currency'|'days'|'pickup'|'exclusions'|'demo'> & Partial<Pick<Tour,'region'|'route_stops'|'image_key'|'end_city'|'stay'|'meals'|'transport'>> & {tier?:TourTier|null;departure_id?:string|null}
export type Alternative=Candidate & {total:number;relaxed:'budget'|'duration'|'region';budgetOver:number;dayDifference:number;departureDate:string|null}
export interface Plan {
  mode:'local-rules'
  preferences:Preferences
  matches:(Candidate & {total:number})[]
  alternatives?:Alternative[]
}
