export interface PrivateReview {
  reference:string
  title?:string
  date?:string
  revision:number
  status:'new'|'draft'|'submitted'|'changes'|'reviewed'
  rating:number|null
  body:string|null
  demo:true
}
