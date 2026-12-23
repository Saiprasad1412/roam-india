import type { PoolClient } from 'pg'
import type { PlanInput, Trip } from '../../../../contracts/trips.js'

const uuid = (id:unknown):id is string => typeof id==='string' &&
  /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id)

export function indiaToday(now = Date.now()) {
  return new Date(now + 330*60000).toISOString().slice(0,10)
}

export function validPlan(value:unknown,today=indiaToday()):value is PlanInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const keys = ['destination','slug','date','travelers','stay','meals','transport','notes']
  if (Object.keys(value).some(k => !keys.includes(k))) return false
  const {destination,slug,date,travelers,stay,meals,transport,notes=''} = value as PlanInput
  return typeof destination==='string' && !!destination.trim() && destination.length<=100 &&
    !/[\u0000-\u001f]/.test(destination) &&
    (slug===null || (typeof slug==='string' && slug.length<=80 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug))) &&
    typeof date==='string' && /^\d{4}-\d{2}-\d{2}$/.test(date) && date>today &&
    Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0,10)===date &&
    Number.isInteger(travelers) && travelers>=1 && travelers<=12 &&
    ['Flexible','Hotel','Homestay','Lodge'].includes(stay) &&
    ['Flexible','Vegetarian','Vegan','Non-vegetarian'].includes(meals) &&
    ['Flexible','Shared','Private','Self-arranged'].includes(transport) &&
    typeof notes==='string' && notes.length<=500 && !notes.includes('\0')
}

export async function trips(db:PoolClient,user:string,read:boolean,query:Record<string,unknown>,body:unknown) {
  await db.query("SELECT set_config('travel.customer_id',$1,true)",[user])
  if (Object.keys(query).some(k=>k!=='id') || (query.id!==undefined && !uuid(query.id))) return {status:400}
  let id = query.id ?? null
  if (!read) {
    if (!body || typeof body!=='object') return {status:400}
    const {action,plan} = body as Record<string,unknown>
    const audit = (event:string) => db.query('INSERT INTO audit_events(actor_id,action) VALUES ($1,$2)',[user,event])
    if (action==='delete' && id && Object.keys(body).length===1) {
      const removed = await db.query('DELETE FROM trip_plans WHERE user_id=$1 AND id=$2',[user,id])
      if (!removed.rowCount) return {status:404}
      await audit('trip_deleted')
      return {status:200,items:[]}
    }
    if (action!==(id?'update':'create') || Object.keys(body).length!==2 || !validPlan(plan)) return {status:400}
    let destination = plan.destination.trim()
    if (plan.slug) {
      const {rows} = await db.query('SELECT place FROM public_catalog WHERE slug=$1',[plan.slug])
      if (!rows.length) return {status:404}
      destination = rows[0].place
    }
    const values = [user,plan.slug,destination,plan.date,plan.travelers,plan.stay,plan.meals,plan.transport,plan.notes?.trim() || '']
    const result = id
      ? await db.query(`UPDATE trip_plans SET package_slug=$2,destination=$3,start_date=$4,
          travelers=$5,stay=$6,meals=$7,transport=$8,notes=$9,updated_at=now()
          WHERE user_id=$1 AND id=$10 RETURNING id`,[...values,id])
      : await db.query(`INSERT INTO trip_plans(user_id,package_slug,destination,start_date,travelers,stay,meals,transport,notes)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,values)
    if (!result.rowCount) return {status:404}
    await audit(id?'trip_updated':'trip_created')
    id = result.rows[0].id
  }
  const result = await db.query<Trip>(`SELECT p.id,p.destination,to_char(p.start_date,'YYYY-MM-DD') AS date,
    p.travelers,p.stay,p.meals,p.transport,p.notes,c.slug,c.title,c.price,
    (c.price::numeric*p.travelers)::float8 AS estimate
    FROM trip_plans p LEFT JOIN public_catalog c ON c.slug=p.package_slug
    WHERE p.user_id=$1 AND ($2::uuid IS NULL OR p.id=$2)
    ORDER BY p.updated_at DESC,p.id`,[user,id])
  if (id && !result.rowCount) return {status:404}
  return {status:200,items:result.rows}
}
