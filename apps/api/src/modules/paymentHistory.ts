import type { PoolClient } from 'pg'
import type { PaymentPage, PaymentRecord } from '../../../../contracts/paymentHistory.js'

export async function paymentHistory(db:PoolClient, user:string, hash:Buffer, query:Record<string,unknown>) {
  const {booking, page='1'} = query
  if (Object.keys(query).some(k=>k!=='booking' && k!=='page') ||
      typeof page!=='string' || !/^([1-9]\d{0,3}|10000)$/.test(page) ||
      (booking!==undefined && (typeof booking!=='string' ||
        !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(booking)))) return {status:400}

  const {rows} = await db.query<PaymentRecord>(
    'SELECT booking,title,trip_date,paise,currency,state,cancelled,expired FROM customer_payment_history($1,$2,$3,$4)',
    [user,hash,booking??null,Number(page)])
  const items:PaymentPage = {
    more: rows.length>10 && Number(page)<10000,
    records: rows.slice(0,10).map(({booking,title,trip_date,paise,currency,state,cancelled,expired})=>
      ({booking,title,trip_date,paise,currency,state,cancelled,expired}))
  }
  return {status:200,items}
}
