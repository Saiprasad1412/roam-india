import type { PoolClient } from 'pg'
import type { Ticket } from '../../../../contracts/support.js'

const uuid = (v:unknown):v is string => typeof v==='string' &&
  /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(v)

export function safeText(v:unknown,max:number):v is string {
  return typeof v==='string' && v.length<=max && !!v.trim() &&
    !/[\u0000-\u0009\u000b-\u001f\u007f]/.test(v) &&
    !/[\p{N}@:/+_=<>]|\p{L}\.\p{L}|\b(bank|passport|aadhaar|aadhar|password|pin|otp|cvv|ifsc|iban|upi|pan)\b/iu.test(v)
}

export function parseSupport(body:unknown) {
  if (!body || typeof body!=='object' || Array.isArray(body)) return
  const {action,id,subject,category,message,booking} = body as Record<string,unknown>
  const size = Object.keys(body).length
  if (action==='create' && size===(booking===undefined?4:5) &&
      (booking===undefined || uuid(booking)) &&
      typeof category==='string' && ['Account','Trip planning','Demo booking','Other'].includes(category) &&
      safeText(subject,100) && !subject.includes('\n') && safeText(message,800)) {
    return {action,category,subject:subject.trim(),message:message.trim(),booking} as const
  }
  if (!uuid(id)) return
  if (action==='follow' && size===3 && safeText(message,800)) return {action,id,message:message.trim()} as const
  if ((action==='close'||action==='reopen') && size===2) return {action,id} as const
}

// Called within the customer/session lock. Every mutation and audit event commits together.
export async function support(db:PoolClient,user:string,read:boolean,query:Record<string,unknown>,body:unknown) {
  if (Object.keys(query).some(k=>!read || k!=='id') || (query.id!==undefined && !uuid(query.id))) return {status:400}
  await db.query("SELECT set_config('travel.customer_id',$1,true)",[user])
  let id = query.id
  if (!read) {
    const input = parseSupport(body)
    if (!input) return {status:400}
    let changed = true
    if (input.action==='create') {
      if (input.booking && !(await db.query('SELECT 1 FROM demo_bookings WHERE user_id=$1 AND id=$2',[user,input.booking])).rowCount)
        return {status:404}
      const created = await db.query<{id:string}>(`INSERT INTO support_tickets(user_id,booking_id,category,subject)
        VALUES ($1,$2,$3,$4) RETURNING id`,[user,input.booking ?? null,input.category,input.subject])
      id = created.rows[0].id
    } else {
      id = input.id
      const ticket = (await db.query('SELECT status FROM support_tickets WHERE user_id=$1 AND id=$2 FOR UPDATE',[user,id])).rows[0]
      if (!ticket) return {status:404}
      if (input.action==='follow' && ticket.status!=='open') return {status:409}
      const status = input.action==='close' ? 'closed' : 'open'
      changed = input.action==='follow' || ticket.status!==status
      if (changed) await db.query('UPDATE support_tickets SET status=$3,updated_at=clock_timestamp() WHERE user_id=$1 AND id=$2',[user,id,status])
    }
    if ('message' in input) await db.query('INSERT INTO support_messages(user_id,ticket_id,message) VALUES ($1,$2,$3)',[user,id,input.message])
    if (changed) await db.query('INSERT INTO audit_events(actor_id,action) VALUES ($1,$2)',[user,'support_'+input.action])
  }
  const {rows} = await db.query<Ticket>(`SELECT id,booking_id,category,subject,status,created_at,updated_at
    FROM support_tickets WHERE user_id=$1 AND ($2::uuid IS NULL OR id=$2)
    ORDER BY updated_at DESC,id`,[user,id ?? null])
  if (id) {
    if (!rows.length) return {status:404}
    rows[0].messages = (await db.query(`SELECT (CASE WHEN simulated THEN 'demo-' ELSE 'customer-' END)||seq::text AS id,message,created_at,simulated
      FROM (SELECT id AS seq,message,created_at,false AS simulated FROM support_messages WHERE user_id=$1 AND ticket_id=$2
        UNION ALL SELECT id,message,created_at,true FROM demo_case_responses WHERE ticket_id=$2) thread
      ORDER BY created_at,simulated,seq`,[user,id])).rows
  }
  return {status:200,items:rows}
}
