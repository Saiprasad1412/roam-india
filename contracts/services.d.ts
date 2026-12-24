export type Kind = 'hotels'|'restaurants'|'transport'|'guides'
export interface Service {
  slug:string
  destination:string
  place:string
  region:string
  kind:Kind
  label:string
  locality:string
  summary:string
  price:number
  currency:'INR'
  unit:string
  inclusions:string
  exclusions:string
  provider:string
  demo:true
}
export interface ServicePage {
  items:Service[]
  more:boolean
  page:number
  limit:number
  destinations:{destination:string,place:string}[]
}
