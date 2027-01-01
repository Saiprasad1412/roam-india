import {localApiBase} from '@/lib/localApiBase'
import { notFound } from 'next/navigation'
import { Header } from '@/components/Header'
import {PublicTravelText,PublicTravelNotice,PublicTravelState,PublicTravelOption} from './PublicTravelText'
import {CompactState} from '@/components/CompactState'
import {ServicePhoto as Photo} from './ServicePhoto'
import { servicePlanHref, servicePlanPreference } from '@/lib/servicePlanPreference'
import { money } from './tours'
import type { Kind, Service, ServicePage } from '../../../../contracts/services'
import styles from './ServicesEditorial.module.css'

const categories = {
  hotels:{title:'Hotels & stays',short:'Stays',unit:'room per night',description:'Make time to rest, from arrival to your next adventure.',photo:'room-example-comfort',caption:'Illustrative room, not a listed property.',verb:'Browse stays'},
  restaurants:{title:'Restaurants & dining',short:'Dining',unit:'meal per person',description:'Discover local dining options and plan meals along the way.',photo:'hyderabad',caption:'Hyderabad destination photograph.',verb:'Explore dining'},
  transport:{title:'Local transport',short:'Transport',unit:'transfer per vehicle',description:'Plan the small journeys that make your whole trip work.',photo:'araku-mist',caption:'Araku Valley area photograph.',verb:'Find transport'},
  guides:{title:'Local guides',short:'Guides',unit:'guide per session',description:'See a destination through stories, walks and local perspectives.',photo:'kerala',caption:'Alappuzha area photograph.',verb:'Explore guides'},
} as const
const kinds = Object.keys(categories) as Kind[]
const destinationImages:Record<string,string>={alappuzha:'kerala',araku:'araku-mist',hyderabad:'hyderabad',gokarna:'murudeshwar',mysuru:'mysuru',warangal:'warangal',vizag:'vizag',munnar:'munnar',madurai:'madurai',rameswaram:'rameswaram'}
const notice = 'Illustrative prices exclude taxes. Fictional listings for planning only; no live availability or reservations.'
export type BrowseProps = {searchParams:Promise<Record<string,string|string[]|undefined>>}

async function read<T>(path:string):Promise<T|null> {
  const response = await fetch(localApiBase()+'/services'+path,{cache:'no-store',signal:AbortSignal.timeout(6000)}).catch(()=>null)
  if (response?.status===404) notFound()
  if (!response?.ok) return null
  try { return await response.json() as T } catch { return null }
}
function Icon({kind}:{kind:Kind|'all'|'pin'|'arrow'|'check'|'cross'|'info'}) {
  const paths:Record<typeof kind,string> = {
    hotels:'M3 18v-8m0 4h18m0 4v-5a2 2 0 0 0-2-2h-7v3M3 11V7m2 4h5V8H5z',
    restaurants:'M5 3v7m3-7v7m3-7v7m-3 0v11M16 3v9h4m0-9v18',
    transport:'M5 17h14M5 17v2m14-2v2M3 17v-5l2-5h14l2 5v5M3 12h18m-15 2h2m8 0h2',
    guides:'M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM12 6l-2 4 4 2-2-6zM5 21l3-4m8 0 3 4',
    all:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
    pin:'M12 21s7-5.3 7-11a7 7 0 1 0-14 0c0 5.7 7 11 7 11zm0-8a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    arrow:'M5 12h14m-6-6 6 6-6 6',check:'m5 12 4 4L19 6',cross:'m6 6 12 12M18 6 6 18',
    info:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 8v5m0-8v1'
  }
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[kind]}/></svg>
}
function Price({item}:{item:Service}) {
  return <div className={styles.price}><span><PublicTravelText text={"Indicative rate"}/></span><strong>{money(item.price)}</strong><small>per {item.unit}</small></div>
}
function ServiceCard({item}:{item:Service}) {
  return <li className={styles.card}>
    <a className={styles.cardImageLink} href={'/services/'+item.slug} aria-label={'View '+item.label}>
      <Photo file={destinationImages[item.destination]} caption={item.place+' · area image'}/>
      <span className={styles.categoryPill}><Icon kind={item.kind}/><PublicTravelText text={categories[item.kind].short}/></span>
    </a>
    <div className={styles.cardBody}>
      <p className={styles.location}><Icon kind="pin"/>{item.locality}, {item.place}</p>
      <h3><a href={'/services/'+item.slug}>{item.label}</a></h3>
      <p className={styles.summary}>{item.summary}</p>
      <div className={styles.cardFooter}><Price item={item}/><a className={styles.detailLink} href={'/services/'+item.slug} aria-label={'View details for '+item.label}><PublicTravelText text={"Details"}/> <Icon kind="arrow"/></a></div>
    </div>
  </li>
}
function CategoryTiles({destination}:{destination:string}) {
  return <nav aria-label="Service categories" className={styles.categoryGrid}>
    {kinds.map(kind=><a key={kind} href={'/'+kind+(destination?'?destination='+encodeURIComponent(destination):'')} className={styles.categoryTile}>
      <div className={styles.categoryIcon}><Icon kind={kind}/></div>
      <div><h2><PublicTravelText text={categories[kind].title}/></h2><p><PublicTravelText text={categories[kind].description}/></p></div>
      <span className={styles.arrowCircle}><Icon kind="arrow"/></span>
    </a>)}
  </nav>
}
function CategoryTabs({active,destination}:{active?:Kind,destination:string}) {
  return <nav aria-label="Service categories" className={styles.tabs}>
    {(['services',...kinds] as const).map(key=><a key={key} aria-current={key===(active??'services')?'page':undefined}
      href={'/'+key+(destination?'?destination='+encodeURIComponent(destination):'')}><Icon kind={key==='services'?'all':key}/><PublicTravelText text={key==='services'?'All services':categories[key].short}/></a>)}
  </nav>
}
function Hero({kind,destination}:{kind?:Kind,destination:string}) {
  const category=kind?categories[kind]:null
  return <section className={styles.hero} aria-labelledby="service-heading">
    <div className={styles.heroCopy}>
      <a className={styles.breadcrumb} href={kind?'/services':'/'}>{kind?'Local services':'Home'} <span aria-hidden="true">/</span> {kind?category?.short:'Local services'}</a>
      <p className={styles.eyebrow}><PublicTravelText text={kind?'Your journey, your choices':'Beyond the itinerary'}/></p>
      <h1 id="service-heading">{category?<PublicTravelText text={category.title}/>:<><PublicTravelText text={"Make every mile"}/><br/> <PublicTravelText text="yours."/></>}</h1>
      <p><PublicTravelText text={category?category.description:'Find the places to stay, eat, get around and explore. Build the details that make a trip feel like your own.'}/></p>
      <div className={styles.heroActions}><a className={styles.primary} href="#service-results">Explore {kind?category?.short.toLowerCase():'services'} <Icon kind="arrow"/></a><a className={styles.heroSecondary} href="/customize"><PublicTravelText text={"Build your own trip"}/> <Icon kind="arrow"/></a></div>
    </div>
    <div className={styles.heroMedia}>
      <Photo file={category?.photo??destinationImages[destination]??'kerala-hero'} caption={category?.caption??(destinationImages[destination]?'Destination area photograph.':'Alappuzha backwaters · destination photograph.')} priority/>
      {!kind&&<div className={styles.heroInset}><Photo file="room-example-comfort" caption="Representative room; not a property listing."/></div>}
    </div>
  </section>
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
  else query.delete('budget') // unlike the category pages, rates have different units
  query.set('limit','12')
  const pageQuery = new URLSearchParams(query);pageQuery.delete('type');pageQuery.delete('limit')
  const href = (page:number)=>base+'?'+new URLSearchParams({...Object.fromEntries(pageQuery),page:String(page)})
  const data = await read<ServicePage>('?'+query)
  const destination = query.get('destination') ?? ''
  const filtered=Boolean(destination||query.get('q')||query.get('budget'))
  return <><Header/><main id="main-content" tabIndex={-1} className={styles.shell} lang="en"><PublicTravelNotice/>
    <Hero kind={kind} destination={destination}/>
    {!kind ? <CategoryTiles destination={destination}/> : <CategoryTabs active={kind} destination={destination}/>}
    <section id="service-results" className={styles.results} aria-labelledby="service-results-heading">
      <header className={styles.sectionHeader}>
        <div><p className={styles.eyebrowLight}><PublicTravelText text={kind?'Discover your options':'A little more local'}/></p><h2 id="service-results-heading"><PublicTravelText text={kind?categories[kind].title:'Explore local services'}/></h2><p><PublicTravelText text={"Choose a destination and find ideas for your trip."}/></p></div>
        <div className={styles.notice}><Icon kind="info"/> Planning preview · fictional catalogue</div>
      </header>
      {!data ? <PublicTravelState kind="error" level={3} title="Services are unavailable" description="The catalogue could not load. Retry with your current criteria or reset the filters."><a href={base+(pageQuery.size?'?'+pageQuery:'')}><PublicTravelText text={"Try again"}/></a><a href={base}><PublicTravelText text={"Reset filters"}/></a></PublicTravelState> : <>
        <form action={base} role="search" className={styles.search}>
          <label><span><PublicTravelText text={"What are you looking for?"}/></span><input name="q" type="search" placeholder="Search by service or locality" maxLength={100} defaultValue={query.get('q') ?? ''}/></label>
          <label><span><PublicTravelText text={"Destination"}/></span><select name="destination" defaultValue={destination}>
            <PublicTravelOption value="" text="All destinations"/>
            {destination && !data.destinations.some(d=>d.destination===destination) && <PublicTravelOption value={destination} text="Unavailable destination"/>}
            {data.destinations.map(d=><option key={d.destination} value={d.destination}>{d.place}</option>)}
          </select></label>
          {kind && <label><span>Max INR / {categories[kind].unit}</span><input name="budget" type="number" min="1" max="2147483647" placeholder="Any budget" defaultValue={query.get('budget') ?? ''}/></label>}
          <button className={styles.primary}><PublicTravelText text={"Find services"}/> <Icon kind="arrow"/></button>
          {filtered&&<a className={styles.clear} href={base}><PublicTravelText text={"Clear"}/></a>}
        </form>
        <div className={styles.resultMeta}><strong>{data.items.length ? 'Showing '+data.items.length+' '+(data.items.length===1?'service':'services') : 'Search results'}{data.page>1?' · page '+data.page:''}</strong><span><PublicTravelText text={notice}/></span></div>
        {!kind && <p className={styles.unitNote}>Want to search within a budget? Choose a category first, since rooms, meals, transfers and guides have different pricing units.</p>}
        {!data.items.length ? <PublicTravelState kind="empty" level={3} title="No matching services" description={'Try another destination, a broader search'+(kind?' or a higher budget.':'.')}><a href={base}>Show all {kind?categories[kind].short.toLowerCase():'services'}</a><a href="/customize"><PublicTravelText text={"Customize a trip"}/></a></PublicTravelState> : <>
          {!kind? kinds.filter(k=>data.items.some(item=>item.kind===k)).map(k=><section key={k} className={styles.collection} aria-labelledby={'collection-'+k}>
            <div className={styles.collectionHeading}><h3 id={'collection-'+k}><Icon kind={k}/><PublicTravelText text={categories[k].title}/></h3><a href={'/'+k+(destination?'?destination='+encodeURIComponent(destination):'')}><PublicTravelText text={categories[k].verb}/> <Icon kind="arrow"/></a></div>
            <ul className={styles.grid}>{data.items.filter(item=>item.kind===k).map(item=><ServiceCard key={item.slug} item={item}/>)}</ul>
          </section>) : <ul className={styles.grid}>{data.items.map(item=><ServiceCard key={item.slug} item={item}/>)}</ul>}
          {(data.page>1||data.more)&&<nav aria-label="Results pages" className={styles.pagination}>
            {data.page>1 && <a className={styles.secondary} href={href(data.page-1)}>Previous</a>}
            <span>Page {data.page}</span>
            {data.more && data.page<10000 && <a className={styles.secondary} href={href(data.page+1)}>Next <Icon kind="arrow"/></a>}
          </nav>}
        </>}
      </>}
    </section>
    <section className={styles.planBanner}><div><p className={styles.eyebrow}><PublicTravelText text={"Make it personal"}/></p><h2><PublicTravelText text={"One trip. All the pieces."}/></h2><p><PublicTravelText text={"Choose the services you need and plan your route, budget and timings in one custom trip draft."}/></p></div><a href="/customize" className={styles.lightButton}><PublicTravelText text={"Customize your trip"}/> <Icon kind="arrow"/></a></section>
  </main></>
}
export async function ServiceDetail({slug}:{slug:string}) {
  if (slug.length>80 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) notFound()
  const item = await read<Service>('/'+slug)
  if (!item) return <><Header/><main id="main-content" tabIndex={-1} className={styles.shell} lang="en"><PublicTravelNotice/><PublicTravelState kind="error" level={1} title="Service unavailable" description="The catalogue could not load this listing. Retry or browse other services."><a href={'/services/'+slug}><PublicTravelText text={"Try again"}/></a><a href="/services"><PublicTravelText text={"Browse services"}/></a></PublicTravelState></main></>
  const category=categories[item.kind]
  const preference=servicePlanPreference(item)
  const related=await read<ServicePage>('?type='+item.kind+'&destination='+encodeURIComponent(item.destination)+'&limit=6')
  return <><Header/><main id="main-content" tabIndex={-1} className={styles.shell} lang="en"><PublicTravelNotice/>
    <nav aria-label="Breadcrumb" className={styles.detailBreadcrumb}><a href="/services"><PublicTravelText text={"Local services"}/></a><span aria-hidden="true">/</span><a href={'/'+item.kind}>{category.short}</a><span aria-hidden="true">/</span><span aria-current="page">{item.label}</span></nav>
    <div className={styles.detailIntro}><div><p className={styles.eyebrowLight}>{category.title}</p><h1>{item.label}</h1><p className={styles.location}><Icon kind="pin"/>{item.locality}, {item.place}, {item.region}</p></div><span className={styles.notice}><Icon kind="info"/> Fictional planning listing</span></div>
    <div className={styles.detailLayout}>
      <div>
        <div className={styles.detailMedia}><Photo file={destinationImages[item.destination]} caption={item.place+' area photograph · not an image of the provider.'} priority/>
        {item.kind==='hotels'&&<div className={styles.detailInset}><Photo file="room-example-comfort" caption="Illustrative room only; not the listed property."/></div>}</div>
        <section className={styles.detailPanel}><p className={styles.eyebrowLight}><PublicTravelText text={"The experience"}/></p><h2><PublicTravelText text={"What to expect"}/></h2><p className={styles.detailSummary}>{item.summary}</p><dl className={styles.facts}><div><dt><PublicTravelText text={"Provider"}/></dt><dd>{item.provider}</dd></div><div><dt><PublicTravelText text={"Locality"}/></dt><dd>{item.locality}</dd></div><div><dt><PublicTravelText text={"Service type"}/></dt><dd>{category.title}</dd></div><div><dt><PublicTravelText text={"Pricing basis"}/></dt><dd>{item.unit}</dd></div></dl></section>
        <section className={styles.detailPanel}><h2><PublicTravelText text={"What's included"}/></h2><div className={styles.inclusion}><div><span className={styles.includeIcon}><Icon kind="check"/></span><div><strong><PublicTravelText text={"Included"}/></strong><p>{item.inclusions}</p></div></div><div><span className={styles.excludeIcon}><Icon kind="cross"/></span><div><strong><PublicTravelText text={"Not included"}/></strong><p>{item.exclusions}</p></div></div></div></section>
      </div>
      <aside className={styles.pricePanel} aria-label="Price and planning options">
        <p className={styles.eyebrowLight}><PublicTravelText text={"Your trip budget"}/></p><Price item={item}/><p><PublicTravelText text={notice}/></p>
        <div className={styles.priceNote}><Icon kind="info"/><p><PublicTravelText text={"This rate is an example, not a booking quote. Plan service allowances in your trip draft."}/></p></div>
        <a className={styles.primary} href={servicePlanHref(item)}>{preference?'Add service preference to trip':'Build a custom trip'} <Icon kind="arrow"/></a>{preference&&<p className={styles.unitNote}>Prefills the destination and service category only. This is not a reservation or this provider&apos;s quoted price.</p>}
        <a className={styles.secondary} href={'/packages?destination='+encodeURIComponent(item.destination)}>Tours in {item.place} <Icon kind="arrow"/></a>
        <a className={styles.textLink} href={'/'+item.kind+'?destination='+encodeURIComponent(item.destination)}>See more {category.short.toLowerCase()} in {item.place}</a>
      </aside>
    </div>
    {related?.items.some(r=>r.slug!==item.slug)&&<section className={styles.collection}><div className={styles.collectionHeading}><h3>More in {item.place}</h3></div><ul className={styles.grid}>{related.items.filter(r=>r.slug!==item.slug).map(r=><ServiceCard key={r.slug} item={r}/>)}</ul></section>}
    <section className={styles.planBanner}><div><p className={styles.eyebrow}><PublicTravelText text={"Explore nearby"}/></p><h2><PublicTravelText text={"Go a little further."}/></h2><p>See curated tours and other local services in {item.place}.</p></div><a href={'/services?destination='+encodeURIComponent(item.destination)} className={styles.lightButton}><PublicTravelText text={"All local services"}/> <Icon kind="arrow"/></a></section>
  </main></>
}