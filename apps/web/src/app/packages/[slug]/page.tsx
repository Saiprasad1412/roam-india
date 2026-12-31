import { notFound } from 'next/navigation'
import { PackageDetails } from '@/features/PackageDetails'
import type { Tour } from '@/features/tours'

export default async function Details({params}:{params:Promise<{slug:string}>}) {
  const {slug} = await params
  if (slug.length>80 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) notFound()
  const response = await fetch('http://127.0.0.1:4000/packages/' + slug,{
    cache:'no-store', signal:AbortSignal.timeout(6000), redirect:'error',
  }).catch(() => null)
  if (response?.status === 404) notFound()
  if (!response?.ok) return <main id="main-content" tabIndex={-1} className="ri-workflow mx-auto max-w-xl p-10">
    <p role="alert">Package details unavailable.</p>
    <a className="mr-6 underline" href={'/packages/'+slug}>Retry</a>
    <a className="underline" href="/packages">All packages</a>
  </main>
  const tour:Tour = await response.json()
  return <PackageDetails tour={tour}/>
}
