import type { SavedPackage } from '../../../../contracts/catalog'

export const GUEST_WISHLIST_KEY='roam:guest-wishlist:v1'
export const GUEST_WISHLIST_EVENT='roam:guest-wishlist-change'
const maxItems=40
export function validGuestSlug(value:unknown):value is string {
 return typeof value==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)&&value.length<=80
}
export function normalizeGuestWishlist(value:unknown):string[]{
 return Array.isArray(value)?[...new Set(value.filter(validGuestSlug))].slice(0,maxItems):[]
}
export function readGuestWishlist():string[]{
 try{return normalizeGuestWishlist(JSON.parse(localStorage.getItem(GUEST_WISHLIST_KEY)||'[]'))}catch{return []}
}
export function writeGuestWishlist(slugs:string[]):boolean{
 try{
  const clean=normalizeGuestWishlist(slugs)
  if(clean.length)localStorage.setItem(GUEST_WISHLIST_KEY,JSON.stringify(clean))
  else localStorage.removeItem(GUEST_WISHLIST_KEY)
  window.dispatchEvent(new Event(GUEST_WISHLIST_EVENT))
  return true
 }catch{return false}
}
export function nextGuestWishlist(current:string[],slug:string,saved:boolean):string[]{
 if(!validGuestSlug(slug))return normalizeGuestWishlist(current)
 const old=normalizeGuestWishlist(current)
 return saved?normalizeGuestWishlist([...old,slug]):old.filter(x=>x!==slug)
}
export function removeConfirmedGuestWishlist(current:string[],confirmed:string[]):string[]{
 const merged=new Set(normalizeGuestWishlist(confirmed))
 return normalizeGuestWishlist(current).filter(x=>!merged.has(x))
}
// Only public slugs cross the guest/account boundary; never keep private server wishlist in browser storage.
export async function syncGuestWishlist(request:typeof fetch=fetch):Promise<{added:number;remaining:number}>{
 const pending=readGuestWishlist()
 if(!pending.length)return {added:0,remaining:0}
 let added=0
 const confirmed:string[]=[]
 const signal=AbortSignal.timeout(8000)
 try{
  const response=await request('/api/auth/wishlist',{cache:'no-store',credentials:'same-origin',signal})
  if(!response.ok)return {added:0,remaining:pending.length}
  const items:SavedPackage[]=await response.json()
  if(!Array.isArray(items))return {added:0,remaining:pending.length}
  const already=new Set(items.map(item=>item.slug))
  if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('roam:wishlist-count',{detail:{count:items.length}}))
  for(const slug of pending){
   if(already.has(slug)){confirmed.push(slug);continue}
   try{
    const result=await request('/api/auth/wishlist',{method:'POST',cache:'no-store',credentials:'same-origin',signal,headers:{'Content-Type':'application/json','X-Travel-Request':'1'},body:JSON.stringify({slug,saved:true})})
    if(result.status===401||result.status===403)break
    if(!result.ok)continue
    const data:SavedPackage[]=await result.json()
    if(Array.isArray(data)&&data.some(item=>item.slug===slug)){confirmed.push(slug);added++;if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('roam:wishlist-count',{detail:{count:data.length}}))}
   }catch{break}
  }
 }catch{/* Keep the local list for a later explicit retry. */}
 writeGuestWishlist(removeConfirmedGuestWishlist(readGuestWishlist(),confirmed))
 return {added,remaining:readGuestWishlist().length}
}