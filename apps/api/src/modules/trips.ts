import type { PoolClient } from 'pg'
import type { PlanInput, Trip } from '../../../../contracts/trips.js'

const uuid = (id:unknown):id is string => typeof id==='string' &&
  /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id)

export function indiaToday(now = Date.now()) {
  return new Date(now + 330*60000).toISOString().slice(0,10)
}

export function validPlan(value:unknown,today=indiaToday()):value is PlanInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const keys = ['destination','slug','tier','date','travelers','stay','meals','transport','notes','custom_days','custom_stops','start_mode','origin_city','transfer_band','custom_services']
  if (Object.keys(value).some(k => !keys.includes(k))) return false
  const {destination,slug,tier,date,travelers,stay,meals,transport,notes='',custom_days,custom_stops,start_mode,origin_city,transfer_band,custom_services} = value as PlanInput
  return typeof destination==='string' && !!destination.trim() && destination.length<=100 &&
    !/[\u0000-\u001f]/.test(destination) &&
    (slug===null || (typeof slug==='string' && slug.length<=80 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug))) &&
    (tier==null || (!!slug && ['Essential','Comfort','Luxury'].includes(tier))) &&
    typeof date==='string' && /^\d{4}-\d{2}-\d{2}$/.test(date) && date>today &&
    Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0,10)===date &&
    Number.isInteger(travelers) && travelers>=1 && travelers<=12 &&
    ['Flexible','Hotel','Homestay','Lodge'].includes(stay) &&
    ['Flexible','Vegetarian','Vegan','Non-vegetarian'].includes(meals) &&
    ['Flexible','Shared','Private','Self-arranged'].includes(transport) &&
    (custom_days==null && (!custom_stops||Array.isArray(custom_stops)&&custom_stops.length===0) || slug===null && Number.isInteger(custom_days) && custom_days!>=1 && custom_days!<=14 && Array.isArray(custom_stops) && custom_stops.length>=1&&custom_stops.length<=12&&custom_stops.every(x=>typeof x==='string'&&x.trim().length>0&&x.length<=80&&!/[\u0000-\u001f]/.test(x))) &&
    ((start_mode==null||start_mode==='meetup')&&(tier==null||tier==='Essential')&&origin_city==null&&transfer_band==null||start_mode==='door'&&!!slug&&(tier==='Comfort'||tier==='Luxury')&&typeof origin_city==='string'&&origin_city.trim().length>0&&origin_city.length<=100&&!/[\u0000-\u001f]/.test(origin_city)&&['local','regional','intercity','long','unknown'].includes(transfer_band||'')) &&
    (custom_services==null||slug===null&&Array.isArray(custom_services)&&custom_services.length<=4&&new Set(custom_services).size===custom_services.length&&custom_services.every(x=>['stay','meals','transport','activities'].includes(x))) &&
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
      const {rows} = await db.query('SELECT place FROM public_catalog WHERE slug=$1 AND ($2::text IS NULL OR tiers ? $2)',[plan.slug,plan.tier??null])
      if (!rows.length) return {status:404}
      destination = rows[0].place
    }
    const values = [user,plan.slug,destination,plan.date,plan.travelers,plan.stay,plan.meals,plan.transport,plan.notes?.trim() || '',plan.tier??null,plan.custom_days??null,plan.custom_stops?.map(s=>s.trim())??[],plan.start_mode??null,plan.origin_city?.trim()??null,plan.transfer_band??null,plan.custom_services??null]
    const result = id
      ? await db.query(`UPDATE trip_plans SET package_slug=$2,destination=$3,start_date=$4,
          travelers=$5,stay=$6,meals=$7,transport=$8,notes=$9,tier=$10,custom_days=$11,custom_stops=$12,start_mode=$13,origin_city=$14,transfer_band=$15,custom_services=$16,updated_at=now()
          WHERE user_id=$1 AND id=$17 RETURNING id`,[...values,id])
      : await db.query(`INSERT INTO trip_plans(user_id,package_slug,destination,start_date,travelers,stay,meals,transport,notes,tier,custom_days,custom_stops,start_mode,origin_city,transfer_band,custom_services)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING id`,values)
    if (!result.rowCount) return {status:404}
    await audit(id?'trip_updated':'trip_created')
    id = result.rows[0].id
  }
  const result = await db.query<Trip>(`SELECT p.id,p.destination,to_char(p.start_date,'YYYY-MM-DD') AS date,
    p.travelers,p.stay,p.meals,p.transport,p.notes,p.custom_days,p.custom_stops,p.start_mode,p.origin_city,p.transfer_band,p.custom_services,c.slug,c.title,p.tier, CASE WHEN p.tier IS NULL THEN c.price ELSE (c.tiers->p.tier->>'price')::int END AS price,
    ((CASE WHEN p.tier IS NULL THEN c.price ELSE (c.tiers->p.tier->>'price')::int END)::numeric*p.travelers)::float8 AS estimate
    FROM trip_plans p LEFT JOIN public_catalog c ON c.slug=p.package_slug
    WHERE p.user_id=$1 AND ($2::uuid IS NULL OR p.id=$2)
    ORDER BY p.updated_at DESC,p.id`,[user,id])
  if (id && !result.rowCount) return {status:404}
  return {status:200,items:result.rows.map(item=>({...item,custom_estimate:customEstimate(item),transfer_estimate:transferEstimate(item)}))}
}

export function customEstimate(item:PlanInput) {
 if(item.slug||!item.custom_days||!item.custom_stops?.length)return null
 const days=item.custom_days,n=item.travelers
 const room=item.stay==='Lodge'?1100:item.stay==='Homestay'?1500:2100
 const lodging=Math.ceil(n/2)*room*(days-1)
 const meal=600*n*days
 const transport=item.transport==='Self-arranged'?0:item.transport==='Private'?Math.ceil(n/4)*3300*days:850*n*days
 const selected=new Set(item.custom_services??['stay','meals','transport'])
 const breakdown={stay:selected.has('stay')?lodging:0,meals:selected.has('meals')?meal:0,transport:selected.has('transport')?transport:0,activities:selected.has('activities')?400*n*days:0}
 const subtotal=Object.values(breakdown).reduce((a,b)=>a+b,0)
 return {low:Math.ceil(subtotal*0.85/100)*100,high:Math.ceil(subtotal*1.25/100)*100,breakdown}
}

// Planning bands are explicitly customer-selected, not map distance or provider price.
export function transferEstimate(item:PlanInput){
 if(item.start_mode!=='door'||!item.transfer_band||item.transfer_band==='unknown')return null
 const distance:{[k:string]:[number,number]}={local:[5,30],regional:[30,150],intercity:[150,350],long:[350,700]}
 const km=distance[item.transfer_band];if(!km)return null
 const cars=Math.ceil(item.travelers/4)
 return {low:Math.ceil(Math.max(900,km[0]*2*12)*cars/100)*100,high:Math.ceil(Math.max(1500,km[1]*2*20)*cars/100)*100,hoursLow:Math.max(1,Math.round(km[0]/55)),hoursHigh:Math.max(1,Math.ceil(km[1]/30))}
}
