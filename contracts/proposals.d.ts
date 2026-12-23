export interface ProposalFields {
  title:string
  destination:string
  region:string
  days:number
  price_inr:number
  pickup:string
  inclusions:string
  exclusions:string
  stay:string
  meals:string
  transport:string
  guide:string
}
export interface Proposal extends ProposalFields {
  id:string
  demo:true
  status:'draft'|'submitted'|'withdrawn'
  revision:number
  updated_at:string
}
