import { notFound } from 'next/navigation'
import { Header } from '@/components/Header'
import { DestinationPhoto } from '@/components/TravelPhoto'
import { money } from '@/features/tours'
import type { Destination } from '../../../../../../contracts/catalog'

export default async function Place({params}:{params:Promise<{slug:string}>}) {
  const {slug} = await params
  if (slug.length>80 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) notFound()
  const response = await fetch('http://127.0.0.1:4000/destinations/'+slug,
    {cache:'no-store',signal:AbortSignal.timeout(6000)}).catch(()=>null)
  if (response?.status===404) notFound()
  const item:Destination|null = response?.ok ? await response.json() : null
  return <><Header/><main className="mx-auto max-w-3xl px-5 py-10">
    <a href="/destinations" className="text-brand underline">All destinations</a>
    {item ? <>
      <h1 className="my-5 text-4xl font-semibold">{item.place}, {item.region}</h1>
      <DestinationPhoto slug={slug}/>
      <p className="text-xl font-semibold">{item.packages} demo {item.packages===1?'package':'packages'} from {money(item.minimum)} per person</p>
      <p className="my-4 text-muted">Illustrative INR prices exclude taxes and travel to pickup. Availability is unconfirmed.</p>
      <a className="inline-block rounded-lg bg-brand px-5 py-3 font-semibold text-white"
        href={'/packages?destination='+slug}>Explore packages in {item.place}</a>
      <a className="mt-4 block text-brand underline" href={'/services?destination='+slug}>Browse demo services in {item.place}</a>
    </> : <p role="alert">Destination unavailable. <a className="underline" href={'/destinations/'+slug}>Retry</a></p>}
  </main></>
}
