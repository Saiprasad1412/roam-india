import type {Tour,SightCard} from '../../../../contracts/catalog'
export type VisitPlace=SightCard&{access_note?:string|null;destination?:string|null}
export type VisitGroup={destination:string|null;places:VisitPlace[]}
type Day=NonNullable<Tour['itinerary']>[number]&{places?:VisitPlace[]}
const nameKey=(title:string)=>title.trim().toLocaleLowerCase('en-IN').replace(/\s+/g,' ')
/** Only explicit catalogue places count. Never infer attractions from logistics text. */
export function placesVisited(tour:Pick<Tour,'itinerary'>){
 const seen=new Set<string>(),groups:VisitGroup[]=[]
 for(const day of (tour.itinerary||[]) as Day[]){
  for(const place of day.places||[]){
   const key=nameKey(place.title)
   if(!key||seen.has(key))continue
   seen.add(key)
   const destination=typeof place.destination==='string'&&place.destination.trim()?place.destination.trim():null
   const previous=groups.at(-1)
   if(previous&&previous.destination===destination)previous.places.push(place)
   else groups.push({destination,places:[place]})
  }
 }
 return {groups,count:seen.size}
}
/** One photograph per verified attraction image; an absent photo is not replaced by unrelated scenery. */
export function attractionGallery(tour:Pick<Tour,'itinerary'>){
 const {groups}=placesVisited(tour),seen=new Set<string>(),photos:{key:string;label:string}[]=[]
 for(const group of groups)for(const place of group.places){
   const candidates=[{image_key:place.image_key,image_label:place.image_label||place.title},...(Array.isArray(place.gallery_photos)?place.gallery_photos:[])]
   for(const photo of candidates){const key=photo.image_key;if(!key||!/^[-a-z0-9]+$/.test(key)||seen.has(key)||!photo.image_label)continue;seen.add(key);photos.push({key,label:photo.image_label})}
 }
 return photos
}
