import type { Tour } from './catalog'

export interface Preferences {
  destination:string
  date:string
  days:number
  budget:number
  travelers:number
}
export type Candidate = Pick<Tour,'slug'|'title'|'place'|'destination'|'price'|'currency'|'days'|'pickup'|'exclusions'|'demo'>
export interface Plan {
  mode:'local-rules'
  preferences:Preferences
  matches:(Candidate & {total:number})[]
}
