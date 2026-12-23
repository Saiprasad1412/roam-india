export interface Tour {
  id:string
  slug:string
  region:'Kerala' | 'Andhra Pradesh' | 'Telangana'
  destination:string
  place:string
  title:string
  days:number
  price:number // Whole INR per person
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
}
export interface CatalogPage { items:Tour[], total:number, page:number, limit:number }
export type SavedPackage = Pick<Tour,'slug'|'title'|'region'|'price'|'days'|'pickup'> & {saved_at:string}


export interface Destination {
  slug:string
  place:string
  region:string
  packages:number
  minimum:number
  currency:'INR'
  demo:true
}
