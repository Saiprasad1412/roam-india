export type TourTier = 'Essential' | 'Comfort' | 'Luxury'
export type MealChoice = 'included' | 'self-arranged'
export interface SightCard {title:string;description:string;image_key?:string|null;image_label?:string|null;access_note?:string|null;destination?:string;gallery_photos?:{image_key:string;image_label:string}[]}
export interface TierPlanDetails {stay_images:string[];stay_facilities:string[];dining:string;vehicle_features:string[];activity_policy:string;day_meals?:string[];day_schedule?:string[];day_logistics?:string[]}
export interface TierOffer {price:number;meal_price?:number;meal_option?:MealChoice;stay:string;meals:string;transport:string;activities:string;pace?:string;plan_details?:TierPlanDetails}
export interface Tour {
  id:string
  slug:string
  region:'Kerala' | 'Andhra Pradesh' | 'Telangana' | 'Karnataka' | 'Tamil Nadu'
  destination:string
  place:string
  title:string
  days:number
  price:number // Whole INR per person
  price_range?:{min:number;max:number}
  currency:'INR'
  demo:true
  operator_name:string
  pickup:string
  includes:string
  exclusions:string
  stay:string
  meals:string
  transport:string
  guide:string
  route_stops?:string[]
  end_city?:string
  itinerary?:{day:number; title:string; activities:string[]; overnight:string;sights?:SightCard[];places?:SightCard[]}[]
  price_basis?:string
  image_key?:string|null
  next_departure?:{id:string;date:string;remaining:number}|null
  tiers?:Partial<Record<TourTier,TierOffer>>
}
export interface CatalogPage { items:Tour[], total:number, page:number, limit:number }
export type SavedPackage = Pick<Tour,'slug'|'title'|'region'|'price'|'days'|'pickup'|'price_range'> & {saved_at:string}


export interface Destination {
  slug:string
  place:string
  region:string
  packages:number
  minimum:number
  currency:'INR'
  demo:true
}

