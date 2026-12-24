import { notFound } from 'next/navigation'
import { Header } from '@/components/Header'
import { DestinationGrid } from '@/features/DestinationGrid'

export default async function Destinations({searchParams}:{searchParams:Promise<{page?:string|string[]}>}) {
  const {page='1'} = await searchParams
  if (typeof page!=='string' || !/^[1-9]\d{0,4}$/.test(page) || Number(page)>10000) notFound()
  return <><Header/><main className="mx-auto max-w-7xl px-5 py-10 lg:px-10">
    <a className="text-brand underline" href="/">Home</a>
    <h1 className="my-5 text-4xl font-semibold">Explore destinations</h1>
    <p>Illustrative INR prices exclude taxes and travel to pickup. Availability is unconfirmed.</p>
    <a className="mt-4 inline-block font-semibold text-brand underline" href="/planner">Plan by budget and trip length →</a>
    <DestinationGrid page={Number(page)} key={page}/>
    <section className="mt-10 border-t border-ink/15 pt-6">
      <h2 className="text-xl font-semibold">Explore local services</h2>
      <a href="/services" className="text-brand underline">Hotels, restaurants, transport and local guides</a>
    </section>
  </main></>
}
