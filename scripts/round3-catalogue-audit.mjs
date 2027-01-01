import {readFile,access} from 'node:fs/promises'
import {resolve} from 'node:path'
const base=process.argv[2]||'http://127.0.0.1:3105'
if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(base))throw Error('Local preview required')
const expected=Number(process.argv[3]||20)
const res=await fetch(base+'/api/packages?limit=24')
if(!res.ok)throw Error('Catalogue HTTP '+res.status)
const data=await res.json()
const rows=data.items
const credits=await readFile(resolve('docs/PHOTO_CREDITS.md'),'utf8')
const failures=[],coverage=[],served=new Map()
const fail=(slug,reason)=>failures.push({slug,reason})
if(rows.length!==expected)fail('catalogue','Expected '+expected+' rows; got '+rows.length)
const allowed=['Essential','Comfort','Luxury']
for(const p of rows){
 if(!p.demo||p.currency!=='INR')fail(p.slug,'Expected explicitly labelled INR demo package')
 if(!Array.isArray(p.itinerary)||p.itinerary.length!==p.days)fail(p.slug,'Day count mismatch')
 const photos=new Set(),names=new Set(),destinations=new Set();let pictured=0
 for(const day of p.itinerary||[]){
  if(!Array.isArray(day.places))fail(p.slug,'Missing structured places on day '+day.day)
  for(const place of day.places||[]){
   if(!place.title||!place.destination||!place.description)fail(p.slug,'Missing named place description or destination')
   names.add(place.title.trim().toLowerCase());destinations.add(place.destination)
   for(const photo of place.gallery_photos||[]){if(!photo.image_key||!photo.image_label)fail(p.slug, 'Invalid supplemental gallery photo');else photos.add(photo.image_key)}
   if(place.image_key){pictured++;photos.add(place.image_key)
    if(!place.image_label)fail(p.slug,'Missing photo label for '+place.title)
   }
  }
 }
 if(photos.size<3)fail(p.slug,'Fewer than three exact/accurately labelled gallery images'); if(p.image_key)photos.add(p.image_key)
 for(const key of photos){
  if(!/^[-a-z0-9]+$/.test(key)){fail(p.slug,'Invalid image key');continue}
  try{await access(resolve('apps/web/public/images/'+key+'.webp'))}catch{fail(p.slug,'Missing exact local image '+key)}
  if(!credits.includes(key+'.webp'))fail(p.slug,'Missing credit entry '+key)
  if(!served.has(key)){const r=await fetch(base+'/images/'+key+'.webp',{method:'HEAD'});served.set(key,r.ok&&r.headers.get('content-type')?.includes('image/webp'))}
  if(!served.get(key))fail(p.slug,'Public photo asset not served '+key)
 }
 for(const name of allowed){
  const t=p.tiers?.[name]
  if(!t||!Number.isInteger(t.price)||t.price<1){fail(p.slug,'Missing '+name+' offer');continue}
  if(t.plan_details?.day_schedule?.length!==p.days||t.plan_details?.day_logistics?.length!==p.days)fail(p.slug,'Incomplete '+name+' day plan')
 }
 const min=Math.min(...allowed.map(n=>p.tiers?.[n]?.price??Infinity))
 const max=Math.max(...allowed.map(n=>(p.tiers?.[n]?.price??0)+(n==='Comfort'?600:n==='Luxury'?900:0)*p.days))
 if(p.price_range?.min!==min||p.price_range?.max!==max)fail(p.slug,'Advertised rate range differs from tier/meal allowances')
 coverage.push({slug:p.slug,days:p.days,places:names.size,destinations:destinations.size,pictured,photos:photos.size,hero:p.image_key||null,min,max})
}
console.log(JSON.stringify({checked:rows.length,uniqueImagesServed:served.size,failures,coverage},null,2))
if(failures.length)process.exitCode=1
