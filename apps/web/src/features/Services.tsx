import { notFound } from 'next/navigation'
import { Header } from '@/components/Header'
import { money } from './tours'
import type { Kind, Service, ServicePage } from '../../../../contracts/services'

const titles = {hotels:'Hotels',restaurants:'Restaurants',transport:'Transport',guides:'Local guides'}
const units = {hotels:'room per night',restaurants:'meal per person',transport:'transfer per vehicle',guides:'guide per session'}
const link = 'font-semibold text-brand underline underline-offset-4'
const field = 'mt-1 block w-full rounded-lg border border-ink/20 bg-white p-3'
const notice = 'Fictional listings only. Illustrative prices exclude taxes. No live availability or reservations.'
export type BrowseProps = {searchParams:Promise<Record<string,string|string[]|undefined>>}

async function read<T>(path:string):Promise<T|null> {
  const response = await fetch('http://127.0.0.1:4000/services'+path,
    {cache:'no-store',signal:AbortSignal.timeout(6000)}).catch(()=>null)
  if (response?.status===404) notFound()
  if (!response?.ok) return null
  return response.json()
}

function Price({item}:{item:Service}) {
  return <p className="my-3 font-semibold">{money(item.price)} per {item.unit}</p>
}

export async function Browse({searchParams,kind}:{kind?:Kind} & BrowseProps) {
  const params = await searchParams
  const base = '/'+(kind ?? 'services')
  const query = new URLSearchParams()
  for (const key of ['destination','q','page','budget']) {
    const value = params[key]
    if (Array.isArray(value)) notFound()
    if (value) query.set(key,value)
  }
  if (kind) query.set('type',kind)
  const href = (page:number)=>base+'?'+new URLSearchParams({...Object.fromEntries(query),page:String(page)})
  const data = await read<ServicePage>('?'+query)
  const destination = query.get('destination') ?? ''
  return <><Header/><main className="mx-auto max-w-6xl px-5 py-10">
    <a className={link} href="/destinations">Destinations</a>
    <h1 className="my-4 text-4xl font-semibold">{kind?titles[kind]:'Local services'}</h1>
    <p>{notice}</p>
    <nav aria-label="Service categories" className="my-6 flex flex-wrap gap-5">
      {['services',...Object.keys(titles)].map(key=><a key={key} className={link}
        aria-current={base==='/'+key?'page':undefined}
        href={'/'+key+(destination?'?destination='+encodeURIComponent(destination):'')}>
        {key==='services'?'All services':titles[key as Kind]}</a>)}
    </nav>
    {!data ? <p role="alert">Cannot load services. <a className={link} href={base+'?'+query}>Retry</a> or <a className={link} href={base}>reset filters</a></p> : <>
      <form action={base} role="search" className="flex flex-wrap items-end gap-4 border-y border-ink/15 py-5">
        <label className="min-w-0 grow">Search services<input name="q" type="search" maxLength={100} className={field} defaultValue={query.get('q') ?? ''}/></label>
        <label>Destination<select className={field} name="destination" defaultValue={destination}>
          <option value="">All destinations</option>
          {destination && !data.destinations.some(d=>d.destination===destination) && <option value={destination}>Unavailable destination</option>}
          {data.destinations.map(d=><option key={d.destination} value={d.destination}>{d.place}</option>)}
        </select></label>
        {kind && <label>Max INR per {units[kind]}<input name="budget" type="number" min="1" max="2147483647" className={field} defaultValue={query.get('budget') ?? ''}/></label>}
        <button className="rounded-lg bg-brand px-6 py-3 font-semibold text-white">Apply</button>
        <a className={link+' py-3'} href={base}>Clear</a>
      </form>
      {!kind && <p className="mt-4 text-muted">Choose a category to filter by budget within one pricing unit.</p>}
      {!data.items.length && <p className="my-6">No matching services on this page.</p>}
      <ul className="my-6 grid gap-5 md:grid-cols-2">
        {data.items.map(item=><li key={item.slug} className="rounded-xl border border-ink/15 bg-white p-6">
          <p className="text-sm text-muted">{titles[item.kind]} · {item.place}</p>
          <h2 className="my-2 text-xl font-semibold"><a className={link} href={'/services/'+item.slug}>{item.label}</a></h2>
          <p>{item.summary}</p><Price item={item}/>
        </li>)}
      </ul>
      <nav aria-label="Results pages" className="flex gap-5">
        {data.page>1 && <a className={link} href={href(data.page-1)}>Previous</a>}
        {data.more && data.page<10000 && <a className={link} href={href(data.page+1)}>Next</a>}
      </nav>
    </>}
  </main></>
}

export async function ServiceDetail({slug}:{slug:string}) {
  if (slug.length>80 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) notFound()
  const item = await read<Service>('/'+slug)
  return <><Header/><main className="mx-auto max-w-3xl px-5 py-10">
    <a className={link} href="/services">All services</a>
    {item ? <>
      <h1 className="my-5 text-4xl font-semibold">{item.label}</h1>
      <p>{item.provider} · {item.locality}, {item.place}, {item.region}</p>
      <p className="mt-6">{item.summary}</p><Price item={item}/>
      <p><strong>Includes</strong> {item.inclusions}</p>
      <p><strong>Excludes</strong> {item.exclusions}</p>
      <p className="my-6 text-muted">{notice}</p>
      <a className={link} href={'/'+item.kind+'?destination='+item.destination}>{titles[item.kind]} in {item.place}</a>
      <a className={link+' block mt-4'} href={'/packages?destination='+item.destination}>Tour packages in {item.place}</a>
    </> : <p role="alert">Service unavailable. <a className={link} href={'/services/'+slug}>Retry</a></p>}
  </main></>
}
