import {createHash} from 'node:crypto'
import type {PoolClient} from 'pg'
import type {TourTier} from '../../../../contracts/catalog.js'
import {validName} from './security.js'
import {transferReview,type TransferChoice} from './packageTransfer.js'
const uuid=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(x)
const keys=(x:Record<string,unknown>,list:string[])=>Object.keys(x).length===list.length&&list.every(k=>Object.hasOwn(x,k))
const record=(x:unknown):x is Record<string,unknown>=>Boolean(x&&typeof x==='object'&&!Array.isArray(x))
type Selection={package:string;tier:TourTier;meal:'included'|'self-arranged';travelers:number;date:string}
type Person={name:string;age:number}
type TransferRequest={pickup:TransferChoice;drop:TransferChoice}
type ContactInput={mobile:string;pickupPoint:string;dropPoint:string;diet:string;access:string;emergencyName:string;emergencyMobile:string}
type Contact=ContactInput&{email:string;emailStatus:'provider-linked'|'account-linked'}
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
 return people.some(p=>p.age>=18)?people:undefined
}
const choice=(v:unknown):v is TransferChoice=>typeof v==='string'&&['base','airport','other','mahabubnagar','guntur','hyderabad','visakhapatnam'].includes(v)
export function parseTransfer(value:unknown,tier:TourTier):TransferRequest|undefined{
 if(!record(value)||!keys(value,['pickup','drop'])||!choice(value.pickup)||!choice(value.drop)||tier==='Essential'&&(value.pickup!=='base'||value.drop!=='base'))return
 return {pickup:value.pickup,drop:value.drop}
}
const mobile=(v:unknown)=>typeof v==='string'&&/^\+?91[6-9]\d{9}$|^[6-9]\d{9}$/.test(v.trim())?'+91'+v.trim().slice(-10):undefined
const text=(v:unknown)=>typeof v==='string'&&v.length<=100&&!/[\u0000-\u001f\u007f]/.test(v)?v.trim():undefined
export function parseContact(value:unknown,tier:TourTier,transfer:TransferRequest):ContactInput|undefined{
 if(!record(value)||!keys(value,['mobile','pickupPoint','dropPoint','diet','access','emergencyName','emergencyMobile']))return
 const phone=mobile(value.mobile),pickupPoint=text(value.pickupPoint),dropPoint=text(value.dropPoint),emergencyName=text(value.emergencyName)
 const emergencyMobile=value.emergencyMobile===''?'':mobile(value.emergencyMobile)
 if(!phone||pickupPoint===undefined||dropPoint===undefined||emergencyName===undefined||emergencyMobile===undefined||Boolean(emergencyName)!==Boolean(emergencyMobile)||
  typeof value.diet!=='string'||!['','vegetarian','vegan','discuss'].includes(value.diet)||typeof value.access!=='string'||!['','step-free','mobility-assistance','discuss'].includes(value.access))return
 if(tier==='Essential'&&(pickupPoint||dropPoint))return
 const needsPoint=(c:TransferChoice)=>c!=='airport'&&c!=='other'
 if(tier!=='Essential'&&(needsPoint(transfer.pickup)!==Boolean(pickupPoint)||needsPoint(transfer.drop)!==Boolean(dropPoint)))return
 return {mobile:phone,pickupPoint,dropPoint,diet:value.diet,access:value.access,emergencyName,emergencyMobile}
}
type Review={slug:string;title:string;pickup:string;tier:TourTier;tier_snapshot:Record<string,unknown>;price:number;packageSubtotal:number;total:number|null;date:string;travelers:number;revision:string;currency:'INR';transport:ReturnType<typeof transferReview>}
async function review(db:PoolClient,selection:Selection,transfer:TransferRequest):Promise<Review|undefined>{
 if(selection.date<=indiaDay())return
 const {rows:[offer]}=await db.query(`SELECT slug,title,pickup,end_city,tiers->$2 AS tier_snapshot,
   (tiers->$2->>'price')::int+CASE WHEN $3='included' THEN package_meal_allowance($2,days) ELSE 0 END AS price
   FROM public_catalog WHERE slug=$1 AND tiers ? $2 AND demo`,[selection.package,selection.tier,selection.meal])
 if(!offer||!Number.isSafeInteger(offer.price)||offer.price<1)return
 const packageSubtotal=offer.price*selection.travelers
 const transport=transferReview(selection.tier,selection.travelers,offer.pickup,offer.end_city||offer.pickup,transfer.pickup,transfer.drop)
 const total=transport.ready?packageSubtotal+transport.supplement!:null
 if(!Number.isSafeInteger(packageSubtotal)||(total!==null&&!Number.isSafeInteger(total)))return
 const snapshot={...offer.tier_snapshot,meal_option:selection.meal}
 const revision=createHash('sha256').update(JSON.stringify([selection,offer.title,offer.pickup,offer.price,snapshot,transport])).digest('hex')
 return {slug:offer.slug,title:offer.title,pickup:offer.pickup,tier:selection.tier,tier_snapshot:snapshot,price:offer.price,packageSubtotal,total,date:selection.date,travelers:selection.travelers,revision,currency:'INR',transport}
}
type Attempt={id:string;selection:Selection;transport_request:TransferRequest|null;revision:string;amount:string|number;state:string;expires_at:string|Date;booking_id:string|null}
const attemptFields='id,selection,transport_request,revision,amount,state,expires_at,booking_id'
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
  const offer=await review(db,selection,{pickup:'base',drop:'base'})
  if(!offer)return {status:404}
  const {rows:[known]}=await db.query("SELECT booking_contact->>'mobile' AS mobile FROM demo_bookings WHERE user_id=$1 AND booking_contact IS NOT NULL ORDER BY created_at DESC LIMIT 1",[user])
  return {status:200,items:[{...offer,contactDefaults:{mobile:known?.mobile||''}}]}
 }
 if(Object.keys(query).length||!record(body))return {status:400}
 if(body.action==='package-price'){
  if(!keys(body,['action','selection','transfer']))return {status:400}
  const selection=parseSelection(body.selection),transfer=selection&&parseTransfer(body.transfer,selection.tier)
  if(!selection||!transfer)return {status:400}
  const offer=await review(db,selection,transfer)
  return offer?{status:200,items:[offer]}:{status:404}
 }
 if(body.action==='package-prepare'){
  if(!keys(body,['action','key','selection','transfer','revision'])||!uuid(body.key)||typeof body.revision!=='string'||! /^[a-f0-9]{64}$/.test(body.revision))return {status:400}
  const selection=parseSelection(body.selection),transfer=selection&&parseTransfer(body.transfer,selection.tier)
  if(!selection||!transfer)return {status:400}
  const {rows:[prior]}=await db.query<Attempt>(`SELECT ${attemptFields} FROM package_checkout_attempts WHERE user_id=$1 AND request_key=$2`,[user,body.key])
  if(prior){
   if(JSON.stringify(parseSelection(prior.selection))!==JSON.stringify(selection))return {status:409}
   if(prior.state==='confirmed')return {status:200,items:[view(prior)]}
   if(prior.state==='pending'&&(!prior.transport_request||JSON.stringify(parseTransfer(prior.transport_request,selection.tier))!==JSON.stringify(transfer)||prior.revision!==body.revision||new Date(prior.expires_at).getTime()<=Date.now())){
    await db.query("UPDATE package_checkout_attempts SET state='expired' WHERE id=$1 AND user_id=$2",[prior.id,user]);prior.state='expired'
   }
   return {status:200,items:[view(prior)]}
  }
  const offer=await review(db,selection,transfer)
  if(!offer||!offer.transport.ready||offer.total===null||offer.revision!==body.revision)return {status:409}
  const {rows:[attempt]}=await db.query<Attempt>(`INSERT INTO package_checkout_attempts(user_id,request_key,selection,transport_request,revision,amount)
   VALUES($1,$2,$3::jsonb,$4::jsonb,$5,$6) RETURNING ${attemptFields}`,[user,body.key,JSON.stringify(selection),JSON.stringify(transfer),offer.revision,offer.total])
  return {status:200,items:[view(attempt)]}
 }
 if(body.action!=='package-settle'||!uuid(body.id)||typeof body.scenario!=='string'||!['success','failure','cancel'].includes(body.scenario)||
 !keys(body,body.scenario==='success'?['action','id','scenario','people','contact']:['action','id','scenario']))return {status:400}
 const {rows:[attempt]}=await db.query<Attempt>(`SELECT ${attemptFields} FROM package_checkout_attempts WHERE user_id=$1 AND id=$2 FOR UPDATE`,[user,body.id])
 if(!attempt)return {status:404}
 const selection=parseSelection(attempt.selection)
 if(!selection)return {status:409}
 const transfer=parseTransfer(attempt.transport_request,selection.tier)
 const people=body.scenario==='success'?parsePeople(body.people,selection.travelers):undefined
 const contactInput=body.scenario==='success'&&transfer?parseContact(body.contact,selection.tier,transfer):undefined
 if(body.scenario==='success'&&(!people||!contactInput))return {status:400}
 const {rows:[account]}=await db.query('SELECT email,google_subject IS NOT NULL AS provider_linked FROM users WHERE id=$1',[user])
 if(!account)return {status:401}
 const contact:Contact|undefined=contactInput?{...contactInput,email:account.email,emailStatus:account.provider_linked?'provider-linked':'account-linked'}:undefined
 if(attempt.state==='confirmed'){
  if(body.scenario!=='success')return {status:409}
  const {rows:[booking]}=await db.query('SELECT traveller_details,booking_contact FROM demo_bookings WHERE user_id=$1 AND id=$2',[user,attempt.booking_id])
  const samePeople=booking&&JSON.stringify(booking.traveller_details.map((p:Person)=>({name:p.name,age:p.age})))===JSON.stringify(people)
  const sameContact=booking?.booking_contact&&contact&&Object.entries(contact).every(([k,v])=>booking.booking_contact[k]===v)
  return samePeople&&sameContact?{status:200,items:[view(attempt)]}:{status:409}
 }
 if(attempt.state!=='pending')return {status:200,items:[view(attempt)]}
 const end=async(state:string)=>{
  await db.query('UPDATE package_checkout_attempts SET state=$1 WHERE id=$2 AND user_id=$3',[state,attempt.id,user]);attempt.state=state
  return {status:200,items:[view(attempt)]}
 }
 if(new Date(attempt.expires_at).getTime()<=Date.now()||!transfer)return end('expired')
 if(body.scenario==='failure')return end('failed')
 if(body.scenario==='cancel')return end('cancelled')
 const offer=await review(db,selection,transfer)
 if(!offer||!offer.transport.ready||offer.revision!==attempt.revision||offer.total!==Number(attempt.amount))return end('expired')
 const {rows:[booking]}=await db.query(`INSERT INTO demo_bookings(user_id,request_key,draft,revision,slug,title,pickup,start_date,travelers,price,tier,tier_snapshot,traveller_details,simulation_payment_id,booking_contact,checkout_transport,transport_supplement)
 VALUES($1,$2,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12::jsonb,$2,$13::jsonb,$14::jsonb,$15) RETURNING id`,
 [user,attempt.id,offer.revision,offer.slug,offer.title,offer.pickup,offer.date,offer.travelers,offer.price,offer.tier,JSON.stringify(offer.tier_snapshot),JSON.stringify(people),JSON.stringify(contact),JSON.stringify(offer.transport),offer.transport.supplement])
 await db.query("UPDATE package_checkout_attempts SET state='confirmed',booking_id=$1 WHERE id=$2 AND user_id=$3",[booking.id,attempt.id,user])
 await db.query("INSERT INTO audit_events(actor_id,action) VALUES($1,'demo_package_payment_confirmed')",[user])
 attempt.booking_id=booking.id;attempt.state='confirmed'
 return {status:200,items:[view(attempt)]}
}
