import {destinationGuides} from './destinationGuide'

export type DestinationGalleryPhoto={key:string;caption:string;context:string}
const nearbyContext:Record<string,Record<string,string>>={
 alappuzha:{'kerala-hero':'Kerala backwaters, regional context'},
 gokarna:{murudeshwar:'Murudeshwar, coastal route stop','malpe-beach':'Malpe near Udupi, coastal route stop'},
 mysuru:{coorg:'Kodagu (Coorg), onward route'},
 vizag:{'borra-caves':'Borra Caves, inland Araku route'},
 munnar:{'mattupetty-dam':'Mattupetty near Munnar',thekkady:'Thekkady, onward Kerala circuit'},
 madurai:{'kodaikanal-lake':'Kodaikanal, onward hill route'},
 rameswaram:{ramanathaswamy:'Ramanathaswamy Temple, Rameswaram'}
}
export function destinationGalleryPhotos(slug:string):DestinationGalleryPhoto[]{
 const guide=destinationGuides[slug]
 if(!guide)return []
 const seen=new Set<string>(),photos:DestinationGalleryPhoto[]=[]
 for(const [key,caption] of [[guide.image,guide.caption],...guide.highlights.map(h=>[h.image,h.caption])]){
  if(!key||!caption||seen.has(key))continue
  seen.add(key)
  photos.push({key,caption,context:nearbyContext[slug]?.[key]??'Destination area'})
 }
 return photos
}
export const nextGalleryPhoto=(index:number,delta:number,count:number)=>count>0?((index+delta)%count+count)%count:0
