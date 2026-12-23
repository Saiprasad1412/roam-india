export interface Preview {
  draft:string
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
  id:string
  status:'simulated'|'simulated_cancelled'
  created_at:string
  cancelled_at:string|null
}
