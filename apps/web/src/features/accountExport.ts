type Row=Record<string,unknown>
type Scalar=string|number|boolean|null
type Projected=Record<string,Scalar>
type Rule=(value:unknown)=>value is Scalar
const row=(v:unknown):v is Row=>!!v&&typeof v==='object'&&!Array.isArray(v)
const text:Rule=(v):v is string=>typeof v==='string'&&v.length<=300
const uuid:Rule=(v):v is string=>typeof v==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(v)
const date:Rule=(v):v is string=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))
const stamp:Rule=(v):v is string=>typeof v==='string'&&v.length<=40&&Number.isFinite(Date.parse(v))
const number:Rule=(v):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=0
const seats:Rule=(v):v is number=>typeof v==='number'&&Number.isInteger(v)&&v>=1&&v<=12
const nullable=(rule:Rule):Rule=>(v):v is Scalar=>v===null||rule(v)
const choice=(...allowed:string[]):Rule=>(v):v is string=>typeof v==='string'&&allowed.includes(v)
const tripPreferenceRules={room_occupancy:nullable((v):v is number=>typeof v==='number'&&Number.isInteger(v)&&v>=1&&v<=4),room_count:nullable(seats),vehicle_type:nullable(choice('sedan','suv','minibus')),vehicle_count:nullable(seats),pickup_preference:nullable(choice('route','door')),return_preference:nullable(choice('route','door')),budget_target:nullable((v):v is number=>typeof v==='number'&&Number.isInteger(v)&&v>=1000&&v<=10000000)}
const rules={
 trips:{id:uuid,slug:nullable(text),title:nullable(text),date,travelers:seats,price:nullable(number),estimate:nullable(number)},
 wishlist:{slug:text,title:text,region:text,price:number,days:number,pickup:text,saved_at:stamp},
 bookings:{id:uuid,draft:uuid,title:text,pickup:text,date,travelers:seats,price:number,total:number,currency:choice('INR'),status:choice('simulated','simulated_cancelled'),created_at:stamp,cancelled_at:nullable(stamp)},
 support:{id:uuid,category:choice('Account','Trip planning','Demo booking','Other'),booking_id:nullable(uuid),status:choice('open','closed'),created_at:stamp,updated_at:stamp},
 'group-reservations':{id:uuid,seats,date,held_until:stamp,reservation:choice('Held','Reserved','Expired','Cancelled','Batch cancelled'),state:choice('Filling up','Confirmed','Completed','Cancelled')}
} satisfies Record<string,Record<string,Rule>>
export const exportSections=['trips','wishlist','bookings','support','group-reservations'] as const
export type ExportSection=typeof exportSections[number]
export const exportDescriptions:Record<ExportSection,string>={
 trips:'Trip draft identifiers, linked published packages, dates, travellers, estimates and bounded room/vehicle/budget preferences (excluding custom locations and free text)',
 wishlist:'Saved published package summaries',
 bookings:'Simulated booking summaries (excluding internal keys and revisions)',
 support:'Support ticket metadata only (excluding subject and messages)',
 'group-reservations':'Your shared-trip reservation and hold summaries'
}
function project(value:unknown,allow:Record<string,Rule>):Projected|null{
 if(!row(value))return null
 const out:Projected={}
 for(const [field,validate] of Object.entries(allow)){
  if(!Object.hasOwn(value,field)||!validate(value[field]))return null
  out[field]=value[field] as Scalar
 }
 return out
}
export function projectProfile(value:unknown){
 if(!row(value)||value.role!=='customer')return null
 const profile=project(value,{id:uuid,name:text,email:text})
 return profile as {id:string;name:string;email:string}|null
}
export function projectSection(section:ExportSection,value:unknown){
 const items=value
 if(!Array.isArray(items))return null
 const limit=500
 const records=items.slice(0,limit).map(item=>{
  const projected=project(item,rules[section])
  if(section!=='trips'||!projected||!row(item))return projected
  // Older API responses omit these optional fields entirely. Never project custom origin or notes.
  for(const [field,validate] of Object.entries(tripPreferenceRules)){
   if(!Object.hasOwn(item,field))continue
   if(!validate(item[field]))return null
   projected[field]=item[field] as Scalar
  }
  return projected
 })
 if(records.some(item=>item===null))return null
 return {records:records as Projected[],truncated:items.length>limit}
}

export async function readOwnerExport(expectedId:string,signal:AbortSignal,request:typeof fetch=fetch){
 const res=await request('/api/auth/account-summary',{method:'GET',credentials:'same-origin',cache:'no-store',redirect:'error',signal})
 if(res.status===401||res.status===403)throw new Error('session')
 if(!res.ok)throw new Error('unavailable')
 const value=await res.json()
 if(!row(value)||!row(value.sections))throw new Error('unavailable')
 const profile=projectProfile(value.profile)
 if(!profile||profile.id!==expectedId)throw new Error('session')
 const sections:Partial<Record<ExportSection,ReturnType<typeof projectSection>>>={}
 for(const section of exportSections){
  const payload=value.sections[section]
  if(!row(payload)||typeof payload.truncated!=='boolean'||!Array.isArray(payload.records)||payload.records.length>500)throw new Error('unavailable')
  const parsed=projectSection(section,payload.records)
  if(!parsed)throw new Error('unavailable')
  sections[section]={...parsed,truncated:payload.truncated}
 }
 signal.throwIfAborted()
 return {format:'Roam India account summary v1',generatedAt:new Date().toISOString(),scope:'Limited owner-scoped demo account summaries, not a complete data archive. Notifications excluded.',profile,sections}
}
