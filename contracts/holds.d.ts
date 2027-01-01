export interface Departure {id:string,slug:string,date:string,remaining:number,demo:true}
export interface Hold {
  id:string
  title:string|null
  archived?:boolean
  plan?:{route_stops?:string[];days?:number}|null
  date:string
  expires:string
  seats:number
  demo:true
  status:'test_allocated'|'active'|'expired'|'released'|'unavailable'
}
