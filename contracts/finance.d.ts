// Decimal strings preserve PostgreSQL bigint counts and exact whole INR sums.
export interface DemoTotals {
  records:string
  active:string
  cancelled:string
  active_inr:string
  cancelled_inr:string
  combined_inr:string
}
export interface DemoReport extends DemoTotals {
  from:string
  to:string
  today:string
}
