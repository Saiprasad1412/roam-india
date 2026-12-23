export type CheckItem = 'itinerary'|'transport'|'accommodation'

export interface DemoTask extends Record<CheckItem,boolean> {
  reference:string
  title:string
  trip_date:string
  travelers:number
  pickup:string
}
