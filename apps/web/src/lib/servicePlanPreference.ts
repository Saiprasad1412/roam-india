import type { Service } from '../../../../contracts/services'
import { PUBLIC_TRIP_STOPS } from './guestPlanHandoff'
import { validGuestSlug } from './guestWishlist'

const categories={hotels:'stay',restaurants:'meals',transport:'transport',guides:'activities'} as const
export type ServicePlanCategory=typeof categories[keyof typeof categories]
export function servicePlanPreference(item:Service):{slug:string;stop:string;category:ServicePlanCategory;label:string}|null{
 if(item?.demo!==true||!validGuestSlug(item.slug)||typeof item.place!=='string'||!Object.hasOwn(categories,item.kind)||typeof item.label!=='string')return null
 const stop=PUBLIC_TRIP_STOPS.find(place=>place.toLowerCase()===item.place.trim().toLowerCase())
 if(!stop)return null
 return {slug:item.slug,stop,category:categories[item.kind],label:item.label}
}
export function servicePlanHref(item:Service):string{
 const plan=servicePlanPreference(item)
 return plan?'/customize?service='+encodeURIComponent(plan.slug):'/customize'
}