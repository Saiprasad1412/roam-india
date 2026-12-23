export interface PlanInput {
  destination:string
  slug:string | null
  date:string
  travelers:number
  stay:string
  meals:string
  transport:string
  notes?:string
}
export interface Trip extends PlanInput {
  id:string
  title:string | null
  price:number | null
  estimate:number | null
}
