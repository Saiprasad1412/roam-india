import type {PoolClient} from 'pg'
import {groupReservations} from './holds.js'

type User={id:string;name:string;email:string;role:string}
const queries={
 trips:`SELECT p.id,c.slug,c.title,to_char(p.start_date,'YYYY-MM-DD') AS date,p.travelers,p.meal_option,
 (p.custom_preferences->>'roomOccupancy')::int AS room_occupancy,(p.custom_preferences->>'roomCount')::int AS room_count,
 p.custom_preferences->>'vehicleType' AS vehicle_type,(p.custom_preferences->>'vehicleCount')::int AS vehicle_count,
 p.custom_preferences->>'pickup' AS pickup_preference,p.custom_preferences->>'return' AS return_preference,(p.custom_preferences->>'budget')::int AS budget_target,
 CASE WHEN p.tier IS NULL THEN c.price ELSE (c.tiers->p.tier->>'price')::int+CASE WHEN p.meal_option='included' THEN package_meal_allowance(p.tier,c.days) ELSE 0 END END AS price,
 ((CASE WHEN p.tier IS NULL THEN c.price ELSE (c.tiers->p.tier->>'price')::int+CASE WHEN p.meal_option='included' THEN package_meal_allowance(p.tier,c.days) ELSE 0 END END)::numeric*p.travelers)::float8 AS estimate
 FROM trip_plans p LEFT JOIN public_catalog c ON c.slug=p.package_slug WHERE p.user_id=$1 ORDER BY p.updated_at DESC,p.id LIMIT 501`,
 wishlist:`SELECT c.slug,c.title,c.region,c.price,c.days,c.pickup,w.saved_at FROM customer_wishlist w JOIN public_catalog c ON c.slug=w.package_slug WHERE w.user_id=$1 ORDER BY w.saved_at DESC,c.slug LIMIT 501`,
 bookings:`SELECT id,draft,title,pickup,to_char(start_date,'YYYY-MM-DD') AS date,travelers,price,checkout_total::float8 AS total,currency,status,created_at,cancelled_at FROM demo_bookings WHERE user_id=$1 ORDER BY created_at DESC,id LIMIT 501`,
 support:`SELECT id,category,booking_id,status,created_at,updated_at FROM support_tickets WHERE user_id=$1 ORDER BY updated_at DESC,id LIMIT 501`
} as const
function bounded(records:unknown[]){return {records:records.slice(0,500),truncated:records.length>500}}
export async function accountSummary(db:PoolClient,user:User,hash:Buffer,query:Record<string,unknown>){
 if(user.role!=='customer')return {status:403}
 if(Object.keys(query).length)return {status:400}
 await db.query("SELECT set_config('travel.customer_id',$1,true)",[user.id])
 const sections:Record<string,ReturnType<typeof bounded>>={}
 for(const [name,sql] of Object.entries(queries)){
   const {rows}=await db.query(sql,[user.id])
   sections[name]=bounded(rows)
 }
 const group=await groupReservations(db,user.id,hash,true,{},null)
 if(group.status!==200||!Array.isArray(group.items))return {status:503}
 sections['group-reservations']=bounded(group.items.map((r:Record<string,unknown>)=>({id:r.id,seats:r.seats,date:r.date,held_until:r.held_until,reservation:r.reservation,state:r.state})))
 return {status:200,report:{profile:{id:user.id,name:user.name,email:user.email,role:'customer'},sections}}
}
