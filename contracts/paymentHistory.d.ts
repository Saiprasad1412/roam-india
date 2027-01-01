export interface PaymentRecord {
  booking: string
  title: string
  trip_date: string
  paise: string
  currency: 'INR'
  state: 'creating' | 'unknown' | 'ordered' | 'captured' | 'review' | 'simulated'
  cancelled: boolean
  expired: boolean
}
export interface PaymentPage {
  records: PaymentRecord[]
  more: boolean
}

