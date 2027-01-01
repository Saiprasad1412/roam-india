export type CollectionKind='package'|'destination'
export interface CollectionSummary{id:string;title:string;archived:boolean;itemCount:number}
export interface CollectionItem{id:string;kind:CollectionKind;value:string;label:string;available:boolean}
export interface Collection extends CollectionSummary{items:CollectionItem[]}
export interface CollectionsReport{collections:CollectionSummary[];collection:Collection|null}
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)
export const collectionId=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(v)
const text=(v:unknown,max:number):v is string=>typeof v==='string'&&v.trim().length>0&&v.length<=max&&!/[\u0000-\u001f\u007f]/.test(v)
export const validCollectionTitle=(v:string)=>text(v.trim(),60)&&!/@|https?:|www\.|\d{7,}/i.test(v)
export const collectionSlug=(v:unknown):v is string=>typeof v==='string'&&v.length<=80&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v)
function summary(v:unknown):CollectionSummary|null{
 if(!record(v)||!collectionId(v.id)||!text(v.title,60)||typeof v.archived!=='boolean'||typeof v.itemCount!=='number'||!Number.isInteger(v.itemCount)||v.itemCount<0||v.itemCount>24)return null
 return {id:v.id,title:v.title,archived:v.archived,itemCount:v.itemCount}
}
export function parseCollections(value:unknown):CollectionsReport|null{
 if(record(value)&&record(value.report))value=value.report
 if(!record(value)||!Array.isArray(value.collections)||value.collections.length>12)return null
 const list=value.collections.map(summary)
 if(list.some(v=>v===null))return null
 let collection:Collection|null=null
 if(value.collection!==null){
  const base=summary(value.collection),raw=value.collection
  if(!base||!record(raw)||!Array.isArray(raw.items)||raw.items.length>24)return null
  const items:CollectionItem[]=[]
  for(const item of raw.items){
   if(!record(item)||!collectionId(item.id)||(item.kind!=='package'&&item.kind!=='destination')||!collectionSlug(item.value)||!text(item.label,200)||typeof item.available!=='boolean')return null
   items.push({id:item.id,kind:item.kind,value:item.value,label:item.label,available:item.available})
  }
  collection={...base,items}
 }
 return {collections:list as CollectionSummary[],collection}
}
export function canAddCollectionItem(collection:Collection,kind:CollectionKind,value:string,published:readonly {value:string}[]){
 return !collection.archived&&collection.itemCount<24&&collectionSlug(value)&&published.some(item=>item.value===value)&&!collection.items.some(item=>item.kind===kind&&item.value===value)
}
export function collectionPublicOptions(raw:unknown,kind:CollectionKind):{value:string;label:string}[]{
 if(!record(raw)||!Array.isArray(raw.items))throw Error()
 return raw.items.flatMap(item=>{
  const label=record(item)?(kind==='destination'?item.place:item.title):null
  return record(item)&&collectionSlug(item.slug)&&text(label,200)?[{value:item.slug,label}]:[]
 })
}
