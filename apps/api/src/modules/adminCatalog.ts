import type {PoolClient} from 'pg'
const slug=(s:unknown):s is string=>typeof s==='string'&&s.length<=80&&/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)
const uuid=(s:unknown):s is string=>typeof s==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(s)
const text=(s:unknown,max=300)=>typeof s==='string'&&s.trim().length>0&&s.length<=max&&!/[\u0000-\u001f]/.test(s)
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)
const int=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isInteger(v)&&v>=min&&v<=max
const date=(s:unknown)=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s
const validPhoto=(value:unknown)=>record(value)&&Object.keys(value).every(k=>['image_key','image_label'].includes(k))&&slug(value.image_key)&&text(value.image_label,160)
const validPlace=(value:unknown)=>record(value)&&Object.keys(value).every(k=>['title','description','image_key','image_label','access_note','destination','gallery_photos'].includes(k))&&
 text(value.title,250)&&text(value.description,300)&&(value.image_key==null||slug(value.image_key))&&(value.image_label==null||text(value.image_label,160))&&
 (value.access_note==null||text(value.access_note,300))&&(value.destination==null||text(value.destination,100))&&
 (value.gallery_photos==null||Array.isArray(value.gallery_photos)&&value.gallery_photos.length<=4&&value.gallery_photos.every(validPhoto)&&new Set(value.gallery_photos.map(photo=>photo.image_key)).size===value.gallery_photos.length)
export function validAdminPackage(v:unknown){
 if(!record(v)||Object.keys(v).some(k=>!['title','destination','days','pickup','end_city','route_stops','itinerary','exclusions','tiers','image_key'].includes(k)))return false
 if(!text(v.title,150)||!slug(v.destination)||!int(v.days,1,30)||!text(v.pickup,100)||!text(v.end_city,100)||!text(v.exclusions,1000)||!Array.isArray(v.route_stops)||v.route_stops.length<1||v.route_stops.length>30||!v.route_stops.every(x=>text(x,100))||!Array.isArray(v.itinerary)||v.itinerary.length!==v.days||!v.itinerary.every((d,i)=>record(d)&&d.day===i+1&&text(d.title,150)&&text(d.overnight,100)&&Array.isArray(d.activities)&&d.activities.length>0&&d.activities.length<=10&&d.activities.every(a=>text(a,200)))||!record(v.tiers)||Object.keys(v.tiers).length!==3||!(v.image_key==null||v.image_key===''||slug(v.image_key)))return false
 const offers=v.tiers
 for(const name of ['Essential','Comfort','Luxury']){
 const t=offers[name]
 if(!record(t)||Object.keys(t).some(k=>!['price','stay','meals','transport','activities','pace','plan_details'].includes(k))||!int(t.price,1,1000000)||!['stay','meals','transport','activities','pace'].every(k=>text(t[k],600)))return false
 }
 for(const name of ['Essential','Comfort','Luxury']){const t=offers[name] as Record<string,unknown>;const d=t.plan_details;if(d!=null&&(!record(d)||!Array.isArray(d.stay_images)||d.stay_images.length>2||!d.stay_images.every(slug)||!Array.isArray(d.stay_facilities)||!d.stay_facilities.every(x=>text(x,200))||!text(d.dining,600)||!Array.isArray(d.vehicle_features)||!d.vehicle_features.every(x=>text(x,300))||!text(d.activity_policy,600)||(['day_meals','day_schedule','day_logistics'].some(k=>d[k]!=null&&(!Array.isArray(d[k])||(d[k] as unknown[]).length!==v.days||!(d[k] as unknown[]).every(x=>text(x,600)))))))return false}
 for(const day of v.itinerary){for(const list of [day.sights,day.places])if(list!=null&&(!Array.isArray(list)||list.length>12||!list.every(validPlace)))return false}
 return Number((offers.Essential as Record<string,unknown>).price)<=Number((offers.Comfort as Record<string,unknown>).price)&&Number((offers.Comfort as Record<string,unknown>).price)<=Number((offers.Luxury as Record<string,unknown>).price)
}
export function validAdminGroup(v:unknown,creating:boolean){
 return record(v)&&Object.keys(v).every(k=>['slug','date','cutoff','capacity','price'].includes(k))&&(!creating||slug(v.slug))&&date(v.date)&&date(v.cutoff)&&String(v.cutoff)<String(v.date)&&int(v.capacity,1,50)&&int(v.price,1,1000000)
}
export async function adminCatalog(db:PoolClient,user:{id:string;role:string},hash:Buffer,read:boolean,query:Record<string,unknown>,body:unknown){
 if(user.role!=='admin')return {status:403}
 if(Object.keys(query).length)return {status:400}
 let args:unknown[]
 if(read)args=['list','all',null,null]
 else {
  if(!record(body)||Object.keys(body).some(k=>!['op','kind','target','data'].includes(k)))return {status:400}
  const {op,kind,target,data}=body
  if(kind==='package'&&slug(target)&&((['create','update'].includes(String(op))&&validAdminPackage(data))||(op==='archive'&&data==null)))args=[op,kind,target,data]
  else if(kind==='group'&&((op==='create'&&target==null&&validAdminGroup(data,true))||(uuid(target)&&((op==='update'&&validAdminGroup(data,false))||(['archive','cancel'].includes(String(op))&&data==null)))))args=[op,kind,target,data]
  else return {status:400}
 }
 const {rows}=await db.query('SELECT admin_catalog_action($1,$2,$3,$4,$5,$6::jsonb) AS result',[user.id,hash,...args.slice(0,3),args[3]==null?null:JSON.stringify(args[3])])
 return rows[0].result
}
