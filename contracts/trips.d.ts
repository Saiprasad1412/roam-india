import type {TourTier,MealChoice} from './catalog'
export interface CustomDay {stop:string; attractions:string[]}
export interface CustomPreferences {
  roomOccupancy: 1|2|3|4
  roomCount: number|null
  vehicleType: 'sedan'|'suv'|'minibus'
  vehicleCount: number|null
  pickup: 'route'|'door'
  return: 'route'|'door'
  originCity: string|null
  budget: number|null
}
export interface PlanInput {
  destination:string
  slug:string | null
  tier?:TourTier|null
  meal_option?:MealChoice|null
  date:string
  travelers:number
  stay:string
  meals:string
  transport:string
  notes?:string
  custom_days?:number|null
  custom_stops?:string[]
  custom_itinerary?:CustomDay[]|null
  custom_preferences?:CustomPreferences|null
  start_mode?:'meetup'|'door'|null
  origin_city?:string|null
  custom_services?:('stay'|'meals'|'transport'|'activities')[]|null
  transfer_band?:'local'|'regional'|'intercity'|'long'|'unknown'|null
}
export interface Trip extends PlanInput {
  id:string
  title:string | null
  archived?:boolean
  archived_plan?:{title:string;days:number;route_stops:string[];itinerary:{day:number;title:string;activities?:string[];overnight?:string}[]}|null
  price:number | null
  estimate:number | null
  transfer_estimate?:{low:number;high:number;hoursLow:number;hoursHigh:number}|null
  custom_estimate?:{low:number;high:number;breakdown:Record<string,number>}|null
}
