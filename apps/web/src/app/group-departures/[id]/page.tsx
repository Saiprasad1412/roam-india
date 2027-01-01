import {localApiBase} from '@/lib/localApiBase'
import {notFound} from 'next/navigation'
import {Header} from '@/components/Header'
import {GroupDepartureDetails} from '@/features/GroupDepartureDetails'
import type {Group} from '@/features/GroupDepartures'
import type {Tour} from '../../../../../../contracts/catalog'

export const dynamic='force-dynamic'
export default async function Page({params}:{params:Promise<{id:string}>}){
 const {id}=await params
 if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id))notFound()
 const response=await fetch(localApiBase()+'/group-departures/'+id,{cache:'no-store',signal:AbortSignal.timeout(6000)}).catch(()=>null)
 if(response?.status===404)notFound()
 if(!response?.ok)return <><Header/><main id="main-content" tabIndex={-1} className="ri-shell py-10"><p role="alert">Group departure unavailable. Try refreshing.</p><a className="ri-btn ri-btn-outline mt-4" href="/group-departures">Browse group trips</a></main></>
 const group:Group=await response.json()
 if(group.id!==id||!group.demo)notFound()
 const pkg=await fetch(localApiBase()+'/packages/'+encodeURIComponent(group.slug),{cache:'no-store',signal:AbortSignal.timeout(6000)}).catch(()=>null)
 if(!pkg?.ok)return <><Header/><main id="main-content" tabIndex={-1} className="ri-shell py-10"><p role="alert">This batch's published itinerary is unavailable. No booking action is offered.</p><a className="ri-btn ri-btn-outline mt-4" href="/group-departures">Browse group trips</a></main></>
 const tour:Tour=await pkg.json()
 if(tour.slug!==group.slug||!tour.tiers?.Essential)notFound()
 return <GroupDepartureDetails initial={group} tour={tour}/>
}