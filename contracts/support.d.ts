export interface Ticket {
  id:string
  category:'Account'|'Trip planning'|'Demo booking'|'Other'
  subject:string
  booking_id:string|null
  status:'open'|'closed'
  created_at:string
  updated_at:string
  messages?:{id:string,message:string,created_at:string}[]
}
