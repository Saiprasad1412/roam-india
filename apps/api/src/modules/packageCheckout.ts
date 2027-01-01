import {createHash} from 'node:crypto'
import type {PoolClient} from 'pg'
import type {TourTier} from '../../../../contracts/catalog.js'
import {validName} from './security.js'

const uuid=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(x)
const keys=(x:Record<string,unknown>,list:string[])=>Object.keys(x).length===list.length&&list.every(k=>Object.hasOwn(x,k))
const record=(x:unknown):x is Record<string,unknown>=>Boolean(x&&typeof x==='object'&&!Array.isArray(x))
type Selection={package:string;tier:TourTier;meal:'included'|'self-arranged';travelers:number;date:string}
type Person={name:string;age:number}
export const indiaDay=()=>new Date(Date.now()+330*60000).toISOString().slice(0,10)
export function parseSelection(value:unknown):Selection|undefined{
 if(!record(value)||!keys(value,['package','tier','meal','travelers','date']))return
 const {package:slug,tier,meal,travelers,date}=value
 if(typeof slug!=='string'||! /^[a-z0-9][a-z0-9-]{0,79}$/.test(slug)||typeof tier!=='string'||!['Essential','Comfort','Luxury'].includes(tier)||
 !(meal==='included'||meal==='self-arranged')||(tier==='Essential'&&meal!=='included')||
 typeof travelers!=='number'||!Number.isInteger(travelers)||travelers<1||travelers>12||typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return
 const parsed=new Date(date+'T00:00:00Z')
 if(!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==date)return
 return {package:slug,tier:tier as TourTier,meal,travelers,date}
}
export function parsePeople(value:unknown,count:number):Person[]|undefined{
 if(!Array.isArray(value)||value.length!==count)return
 const people:Person[]=[]
 for(const item of value){
  if(!record(item)||!keys(item,['name','age'])||!validName(item.name)||typeof item.age!=='number'||!Number.isInteger(item.age)||item.age<0||item.age>120)return
  people.push({name:item.name.trim(),age:item.age})
 }
 if(!people.some(p=>p.age>=18))return
 return people
}
type Review={slug:string;title:string;pickup:string;tier:TourTier;tier_snapshot:Record<string,unknown>;price:number;total:number;date:string;travelers:number;revision:string;currency:'INR'}
async function review(db:PoolClient,selection:Selection):Promise<Review|undefined>{
 if(selection.date<=indiaDay())return
 const {rows:[offer]}=await db.query(`SELECT slug,title,pickup,tiers->$2 AS tier_snapshot,
   (tiers->$2->>'price')::int+CASE WHEN $3='included' THEN package_meal_allowance($2,days) ELSE 0 END AS price
   FROM public_catalog WHERE slug=$1 AND tiers ? $2 AND demo`,[selection.package,selection.tier,selection.meal])
 if(!offer||!Number.isSafeInteger(offer.price)||offer.price<1)return
 const total=offer.price*selection.travelers
 if(!Number.isSafeInteger(total))return
 const snapshot={...offer.tier_snapshot,meal_option:selection.meal}
 const revision=createHash('sha256').update(JSON.stringify([selection,offer.title,offer.pickup,offer.price,snapshot])).digest('hex')
 return {slug:offer.slug,title:offer.title,pickup:offer.pickup,tier:selection.tier,tier_snapshot:snapshot,price:offer.price,total,date:selection.date,travelers:selection.travelers,revision,currency:'INR'}
}
type Attempt={id:string;selection:Selection;revision:string;amount:string|number;state:string;expires_at:string|Date;booking_id:string|null}
const attemptFields='id,selection,revision,amount,state,expires_at,booking_id'
const view=(a:Attempt)=>({id:a.id,state:a.state,amount:Number(a.amount),booking:a.booking_id,expires:a.expires_at})
export function isPackageCheckout(read:boolean,query:Record<string,unknown>,body:unknown){
 return read?Object.hasOwn(query,'package'):record(body)&&typeof body.action==='string'&&body.action.startsWith('package-')
}
export async function packageCheckout(db:PoolClient,user:string,read:boolean,query:Record<string,unknown>,body:unknown){
 await db.query("SELECT set_config('travel.customer_id',$1,true)",[user])
 if(read){
  if(!keys(query,['package','tier','meal','travelers','date'])||typeof query.travelers!=='string'||!/^([1-9]|1[0-2])$/.test(query.travelers))return {status:400}
  const selection=parseSelection({...query,travelers:Number(query.travelers)})
  if(!selection)return {status:400}
  const offer=await review(db,selection)
  return offer?{status:200,items:[offer]}:{status:404}
 }
 if(Object.keys(query).length||!record(body))return {status:400}
 if(body.action==='package-prepare'){
  if(!keys(body,['action','key','selection','revision'])||!uuid(body.key)||typeof body.revision!=='string'||! /^[a-f0-9]{64}$/.test(body.revision))return {status:400}
  const selection=parseSelection(body.selection)
  if(!selection)return {status:400}
  // Shared auth route holds the user lock, so concurrent retries serialize.
  const {rows:[prior]}=await db.query<Attempt>(`SELECT ${attemptFields} FROM package_checkout_attempts WHERE user_id=$1 AND request_key=$2`,[user,body.key])
  if(prior){
   if(JSON.stringify(parseSelection(prior.selection))!==JSON.stringify(selection))return {status:409}
   if(prior.state==='pending'&&(prior.revision!==body.revision||new Date(prior.expires_at).getTime()<=Date.now())){
    await db.query("UPDATE package_checkout_attempts SET state='expired' WHERE id=$1 AND user_id=$2",[prior.id,user]);prior.state='expired'
   }
   return {status:200,items:[view(prior)]}
  }
  const offer=await review(db,selection)
  if(!offer||offer.revision!==body.revision)return {status:409}
  const {rows:[attempt]}=await db.query<Attempt>(`INSERT INTO package_checkout_attempts(user_id,request_key,selection,revision,amount)
   VALUES($1,$2,$3::jsonb,$4,$5) RETURNING ${attemptFields}`,[user,body.key,JSON.stringify(selection),offer.revision,offer.total])
  return {status:200,items:[view(attempt)]}
 }
 if(body.action!=='package-settle'||!uuid(body.id)||typeof body.scenario!=='string'||!['success','failure','cancel'].includes(body.scenario)||
 !keys(body,body.scenario==='success'?['action','id','scenario','people']:['action','id','scenario']))return {status:400}
 const {rows:[attempt]}=await db.query<Attempt>(`SELECT ${attemptFields} FROM package_checkout_attempts WHERE user_id=$1 AND id=$2 FOR UPDATE`,[user,body.id])
 if(!attempt)return {status:404}
 const selection=parseSelection(attempt.selection)
 if(!selection)return {status:409}
 const people=body.scenario==='success'?parsePeople(body.people,selection.travelers):undefined
 if(body.scenario==='success'&&!people)return {status:400}
 if(attempt.state==='confirmed'){
  if(body.scenario!=='success')return {status:409}
  const {rows:[booking]}=await db.query('SELECT traveller_details FROM demo_bookings WHERE user_id=$1 AND id=$2',[user,attempt.booking_id])
  return booking&&JSON.stringify(booking.traveller_details.map((p:Person)=>({name:p.name,age:p.age})))===JSON.stringify(people)?{status:200,items:[view(attempt)]}:{status:409}
 }
 if(attempt.state!=='pending')return {status:200,items:[view(attempt)]}
 const end=async(state:string)=>{
  await db.query('UPDATE package_checkout_attempts SET state=$1 WHERE id=$2 AND user_id=$3',[state,attempt.id,user])
  attempt.state=state
  return {status:200,items:[view(attempt)]}
 }
 if(new Date(attempt.expires_at).getTime()<=Date.now())return end('expired')
 if(body.scenario==='failure')return end('failed')
 if(body.scenario==='cancel')return end('cancelled')
 // Never accept client amount/status. The explicit demo success scenario is simulated by the server;
 // catalogue and reviewed amount must still match within this transaction.
 const offer=await review(db,selection)
 if(!offer||offer.revision!==attempt.revision||offer.total!==Number(attempt.amount))return end('expired')
 const {rows:[booking]}=await db.query(`INSERT INTO demo_bookings(user_id,request_key,draft,revision,slug,title,pickup,start_date,travelers,price,tier,tier_snapshot,traveller_details,simulation_payment_id)
 VALUES($1,$2,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12::jsonb,$2) RETURNING id`,
 [user,attempt.id,offer.revision,offer.slug,offer.title,offer.pickup,offer.date,offer.travelers,offer.price,offer.tier,JSON.stringify(offer.tier_snapshot),JSON.stringify(people)])
 await db.query("UPDATE package_checkout_attempts SET state='confirmed',booking_id=$1 WHERE id=$2 AND user_id=$3",[booking.id,attempt.id,user])
 await db.query("INSERT INTO audit_events(actor_id,action) VALUES($1,'demo_package_payment_confirmed')",[user])
 attempt.booking_id=booking.id;attempt.state='confirmed'
 return {status:200,items:[view(attempt)]}
}


