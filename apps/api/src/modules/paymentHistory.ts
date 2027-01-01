import type { PoolClient } from 'pg'
import type { PaymentPage, PaymentRecord } from '../../../../contracts/paymentHistory.js'

export async function paymentHistory(db:PoolClient, user:string, hash:Buffer, query:Record<string,unknown>) {
  const {booking, page='1',kind='gateway'} = query
  if (Object.keys(query).some(k=>k!=='booking' && k!=='page' && k!=='kind') || (kind!=='gateway'&&kind!=='simulator') ||
      typeof page!=='string' || !/^([1-9]\d{0,3}|10000)$/.test(page) ||
      (booking!==undefined && (typeof booking!=='string' ||
        !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(booking)))) return {status:400}

  if(kind==='simulator')await db.query("SELECT set_config('travel.customer_id',$1,true)",[user])
  const {rows} = kind==='simulator'?await db.query<PaymentRecord>(
    `SELECT id AS booking,title,to_char(start_date,'YYYY-MM-DD') AS trip_date,(checkout_total*100)::text AS paise,currency,
     'simulated' AS state,cancelled_at IS NOT NULL AS cancelled,false AS expired FROM demo_bookings
     WHERE user_id=$1 AND simulation_payment_id IS NOT NULL AND ($2::uuid IS NULL OR id=$2)
     ORDER BY created_at DESC,id LIMIT 11 OFFSET $3`,[user,booking??null,(Number(page)-1)*10]):
    await db.query<PaymentRecord>(
    'SELECT booking,title,trip_date,paise,currency,state,cancelled,expired FROM customer_payment_history($1,$2,$3,$4)',
    [user,hash,booking??null,Number(page)])
  const items:PaymentPage = {
    more: rows.length>10 && Number(page)<10000,
    records: rows.slice(0,10).map(({booking,title,trip_date,paise,currency,state,cancelled,expired})=>
      ({booking,title,trip_date,paise,currency,state,cancelled,expired}))
  }
  return {status:200,items}
}
