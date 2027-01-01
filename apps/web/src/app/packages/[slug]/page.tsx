import {localApiBase} from '@/lib/localApiBase'
import {notFound,redirect} from 'next/navigation'
import {cache} from 'react'
import {PackageDetails} from '@/features/PackageDetails'
import {PackageLabel} from '@/features/PackageLabel'
import type {Tour} from '@/features/tours'
import {restoredPackageSelection} from '@/features/packagePricing'
import {previewMetadata} from '@/lib/previewMetadata'
const versionReplacements:Record<string,string>={'old-city':'old-city-2027','south-warangal-day':'south-warangal-day-2027','south-vizag-araku':'south-vizag-araku-2027'}
const valid=(slug:string)=>slug.length<=80&&/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)
const readTour=cache(async(slug:string)=>{if(!valid(slug))return {status:404};const response=await fetch(localApiBase()+'/packages/'+slug,{cache:'no-store',signal:AbortSignal.timeout(6000),redirect:'error'}).catch(()=>null);if(!response?.ok)return {status:response?.status??503};return {status:200,tour:await response.json() as Tour}})
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const {slug}=await params,result=await readTour(slug);const t=result.tour;return previewMetadata(t?.title||'Tour Package',t?`${t.days} days through ${t.route_stops?.join(', ')||t.place}. Explore the illustrative itinerary and travel styles.`:'Explore the currently published tour catalogue.',`/packages/${slug}`,t?.image_key?`/images/${t.image_key}.webp`:undefined)}
export default async function Details({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const {slug}=await params,result=await readTour(slug)
 if(result.status===404){const replacement=versionReplacements[slug];if(replacement&&(await readTour(replacement)).tour)redirect('/packages/'+replacement);notFound()}
 if(!result.tour)return <main id="main-content" tabIndex={-1} className="ri-workflow mx-auto max-w-xl p-10"><p role="alert"><PackageLabel text="Package details unavailable."/></p><a className="mr-6 underline" href={'/packages/'+slug}><PackageLabel text="Retry"/></a><a className="underline" href="/packages"><PackageLabel text="All packages"/></a></main>
 const query=await searchParams; const selection=restoredPackageSelection(query)
 return <PackageDetails tour={result.tour} initialTier={query.tier===selection.tier?selection.tier:undefined} initialTravellers={selection.travellers} initialMeal={query.meal==="included"?"included":"self-arranged"}/>
}

