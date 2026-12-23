export interface Ticket {
  id:string
  category:'Account'|'Trip planning'|'Demo booking'|'Other'
  subject:string
  booking_id:string|null
  status:'open'|'closed'
  created_at:string
  updated_at:string
  messages?:(CaseMessage & {id:string})[]
}
export interface CaseMessage {message:string,created_at:string,simulated:boolean}
export interface CaseSummary {reference:string,category:Ticket['category'],created_at:string,mine:boolean}
export interface CaseThread {claim:string,subject:string,messages:CaseMessage[]}
