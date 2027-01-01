import type {SavedPackage} from '../../../../contracts/catalog'

export const wishlistSorts=['recent','price-low','price-high','shortest'] as const
export type WishlistSort=typeof wishlistSorts[number]
export function visibleWishlist(items:readonly SavedPackage[],region:string,duration:string,sort:WishlistSort,guest:boolean):SavedPackage[]{
 const matching=items.filter(item=>(!region||item.region===region)&&(!duration||String(item.days)===duration))
 if(sort==='price-low')return [...matching].sort((a,b)=>a.price-b.price||a.title.localeCompare(b.title))
 if(sort==='price-high')return [...matching].sort((a,b)=>b.price-a.price||a.title.localeCompare(b.title))
 if(sort==='shortest')return [...matching].sort((a,b)=>a.days-b.days||a.title.localeCompare(b.title))
 return guest?[...matching].reverse():matching
}
export function changedWishlistPrices(previous:readonly SavedPackage[],latest:readonly SavedPackage[]):Record<string,number>{
 const map=new Map(previous.map(item=>[item.slug,item.price]))
 return Object.fromEntries(latest.filter(item=>map.has(item.slug)&&map.get(item.slug)!==item.price).map(item=>[item.slug,map.get(item.slug)!]))
}
export function undoScopeMatches(scope:'guest'|'ready',current:'loading'|'guest'|'ready'|'error'):boolean{return scope===current}
export function confirmedWishlistUndo(previous:boolean,next:boolean,requested:boolean):boolean|null{
 return next===requested&&previous!==next?previous:null
}
