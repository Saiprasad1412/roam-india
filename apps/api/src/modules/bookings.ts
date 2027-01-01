import type { PoolClient } from 'pg'
import type { DemoBooking, Preview } from '../../../../contracts/bookings.js'

const uuid = (value:unknown):value is string => typeof value==='string' &&
  /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(value)

export function parseBooking(body:unknown) {
  if (!body || typeof body!=='object') return
  const {action,id,draft,key,revision} = body as Record<string,unknown>
  const size = Object.keys(body).length
  if (action==='cancel' && uuid(id) && size===2) return {action,id} as const
  if (action==='create' && uuid(draft) && uuid(key) && size===4 &&
      typeof revision==='string' && /^[a-f0-9]{64}$/.test(revision)) {
    return {action,draft,key,revision} as const
  }
}

const fields = `draft,revision,tier,tier_snapshot,title,pickup,to_char(start_date,'YYYY-MM-DD') AS date,travelers,price`
const snapshot = `id,${fields},checkout_total::float8 AS total,total::float8 AS package_subtotal,transport_supplement,currency,status,created_at,cancelled_at,traveller_details,simulation_payment_id,booking_contact,checkout_transport`

// The shared auth transaction locks the customer row across sessions before this runs.
export async function bookings(db:PoolClient,user:string,read:boolean,query:Record<string,unknown>,body:unknown) {
  const keys = Object.keys(query)
  if (keys.length && (!read || keys.length!==1 || !['id','draft'].includes(keys[0]) ||
      !uuid(query[keys[0]]))) return {status:400}
  await db.query("SELECT set_config('travel.customer_id',$1,true)",[user])
  if (read && query.draft) {
    const {rows} = await db.query<Preview>(`SELECT ${fields},price::float8*travelers AS total,'INR' AS currency
      FROM demo_checkout WHERE user_id=$1 AND draft=$2`,[user,query.draft])
    return rows.length ? {status:200,items:rows} : {status:404}
  }
  if (read) {
    const projection=query.id?snapshot:snapshot.replace('traveller_details','NULL::jsonb AS traveller_details').replace('booking_contact','NULL::jsonb AS booking_contact').replace('checkout_transport','NULL::jsonb AS checkout_transport')
    const {rows} = await db.query<DemoBooking>(`SELECT ${projection} FROM demo_bookings
      WHERE user_id=$1 AND ($2::uuid IS NULL OR id=$2) ORDER BY created_at DESC,id`,[user,query.id ?? null])
    return query.id && !rows.length ? {status:404} : {status:200,items:rows}
  }

  const input = parseBooking(body)
  if (!input) return {status:400}
  const audit = (event:string) => db.query('INSERT INTO audit_events(actor_id,action) VALUES ($1,$2)',[user,event])
  if (input.action==='cancel') {
    const args = [user,input.id]
    const changed = await db.query('UPDATE demo_bookings SET cancelled_at=now() WHERE user_id=$1 AND id=$2 AND cancelled_at IS NULL',args)
    if (changed.rowCount) await audit('demo_booking_cancelled')
    const {rows} = await db.query<DemoBooking>(`SELECT ${snapshot} FROM demo_bookings WHERE user_id=$1 AND id=$2`,args)
    return rows.length ? {status:200,items:rows} : {status:404}
  }

  const {key,draft,revision} = input
  const previous = await db.query<DemoBooking>(`SELECT ${snapshot} FROM demo_bookings
    WHERE user_id=$1 AND request_key=$2`,[user,key])
  const existing = previous.rows[0]
  if (existing) {
    if (existing.draft!==draft || existing.revision!==revision) return {status:409}
    return {status:200,items:previous.rows}
  }

  // Recheck publication, date, price and reviewed revision in the insert statement.
  const created = await db.query<DemoBooking>(`INSERT INTO demo_bookings
    (user_id,request_key,draft,revision,slug,title,pickup,start_date,travelers,price,tier,tier_snapshot)
    SELECT user_id,$2,draft,revision,slug,title,pickup,start_date,travelers,price,tier,tier_snapshot
    FROM demo_checkout WHERE user_id=$1 AND draft=$3 AND revision=$4
    RETURNING ${snapshot}`,[user,key,draft,revision])
  if (!created.rowCount) return {status:409}
  await audit('demo_booking_created')
  return {status:200,items:created.rows}
}
