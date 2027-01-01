import {localApiBase} from '@/lib/localApiBase'
import {notFound} from 'next/navigation'
import {previewMetadata} from '@/lib/previewMetadata'
import {Header} from '@/components/Header'
import {TierDetailedPlan} from '@/features/TierDetailedPlan'
import {PrintItineraryButton} from '@/features/PrintItineraryButton'
import {restoredPackageSelection} from '@/features/packagePricing'
import type {Tour} from '@/features/tours'
import './print-itinerary.css'
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const {slug}=await params;return previewMetadata('Printable Itinerary','Print or save a selected travel style itinerary reference.',`/packages/${slug}/itinerary`)}
export default async function Page({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const {slug}=await params;if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||slug.length>80)notFound()
 const response=await fetch(localApiBase()+'/packages/'+slug,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)}).catch(()=>null)
 if(response?.status===404)notFound();if(!response?.ok)return <><Header/><main id="main-content" tabIndex={-1} className="ri-shell py-10"><h1>Itinerary unavailable</h1><p>Try refreshing or return to the package.</p><a className="ri-btn ri-btn-outline" href={'/packages/'+slug}>Back to package</a></main></>
 const tour:Tour=await response.json(),selection=restoredPackageSelection(await searchParams),tier=tour.tiers?.[selection.tier]?selection.tier:'Essential'
 return <><Header/><main id="main-content" tabIndex={-1} className="ri-shell ri-print-itinerary py-8"><div className="ri-print-intro flex flex-wrap gap-3 items-center justify-between mb-5"><a href={'/packages/'+slug+'?tier='+tier} className="text-brand underline">Back to package</a><PrintItineraryButton/></div><div className="ri-print-title mb-6"><p className="ri-eyebrow">Roam India · Itinerary reference</p><h1 className="text-3xl font-bold">{tour.title}</h1><p>Illustrative {tier} plan. No actual hotel, travel arrangement, reservation or charge.</p></div><TierDetailedPlan tour={tour} tier={tier} collapsible={false}/><p className="mt-5 text-sm text-muted">Use Print / Save as PDF and choose your browser's Save as PDF destination. Photo sources are credited in the website's Photo Credits page.</p></main></>
}
