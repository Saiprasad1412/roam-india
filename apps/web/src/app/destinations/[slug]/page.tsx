import {localApiBase} from '@/lib/localApiBase'
import {WishlistHeart} from '@/features/Wishlist'
import { notFound } from 'next/navigation'
import {previewMetadata} from '@/lib/previewMetadata'
import { Header } from '@/components/Header'
import {CompactState} from '@/components/CompactState'
import { TravelPhoto } from '@/components/TravelPhoto'
import { destinationGuides, destinationPractical, destinationMapUrl, knownRegion, regionStories } from '@/features/destinationGuide'
import { money } from '@/features/tours'
import type { CatalogPage, Destination } from '../../../../../../contracts/catalog'
import styles from '../destination-guide.module.css'

const destinationNames:Record<string,string>={alappuzha:'Alappuzha',araku:'Araku Valley',hyderabad:'Hyderabad',warangal:'Warangal',gokarna:'Gokarna & coastal Karnataka',mysuru:'Mysuru & Coorg',vizag:'Visakhapatnam & Araku',munnar:'Munnar & Kerala circuit',madurai:'Madurai & Kodaikanal',rameswaram:'Rameswaram'}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const {slug}=await params,guide=destinationGuides[slug];return previewMetadata(destinationNames[slug]||'Destination Guide',guide?.intro||'Explore destination inspiration and related South India routes.',`/destinations/${slug}`,guide?`/images/${guide.image}.webp`:undefined)}
export default async function Place({params}:{params:Promise<{slug:string}>}) {
  const {slug} = await params
  if (slug.length>80 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) notFound()
  const [response,catalogue]=await Promise.all([
    fetch(localApiBase()+'/destinations/'+slug,{cache:'no-store',signal:AbortSignal.timeout(6000)}).catch(()=>null),
    fetch(localApiBase()+'/packages?destination='+slug+'&limit=24&view=cards',{cache:'no-store',signal:AbortSignal.timeout(6000)}).catch(()=>null)
  ])
  if (response?.status===404) notFound()
  const item:Destination|null = response?.ok ? await response.json().catch(()=>null) : null
  const guides=destinationGuides[slug], region=item?knownRegion(item.region):undefined
  const routes:CatalogPage|null=catalogue?.ok?await catalogue.json().catch(()=>null):null
  const practical=destinationPractical[slug]
  const durations=routes?.items.map(tour=>tour.days).filter(days=>Number.isInteger(days)&&days>0)??[]
  const durationText=durations.length&&routes&&routes.total===routes.items.length ? (Math.min(...durations)===Math.max(...durations)?String(durations[0]):Math.min(...durations)+"–"+Math.max(...durations)) : null
  return <><Header/><main id="main-content" tabIndex={-1} className={styles.shell}>
    <div className={styles.crumb}><a href="/">Home</a><span aria-hidden="true">/</span><a href="/destinations">Destinations</a>{item&&<><span aria-hidden="true">/</span><span>{item.place}</span></>}</div>
    {item ? <>
      <section className={styles.detailHero}>
        <div className={styles.detailHeroText}><p className={styles.kicker}>{item.region} · DESTINATION GUIDE</p><h1>{item.place}</h1><h2 className={styles.sectionTitle}>{guides?.headline||'Discover this part of South India'}</h2><p className="mt-4">{guides?.intro||'Get to know the destination through the published tour routes in our demo catalogue.'}</p><div className={styles.tags}>{guides?.tags.map(tag=><span key={tag}>{tag}</span>)}</div></div>
        {guides&&region&&<div className={styles.visual}><TravelPhoto region={region} destination={slug} imageKey={guides.image} hero sizes="(max-width:760px) 90vw, 49vw"/><span className={styles.imageCredit}>{guides.caption}</span></div>}
      </section>
      <div className={styles.detailGrid}>
        <div>
          <section className={styles.detailSection}><p className={styles.kicker}>What to explore</p><h2>Discover the character of this place.</h2>
            {region&&<p>{regionStories[region].description}</p>}
            <div className={styles.highlightGrid}>
              {guides?.highlights.map(h=><article className={styles.highlight} key={h.title}>
                {h.image&&region&&<div className={styles.visual}><TravelPhoto region={region} imageKey={h.image}/>{h.caption&&<span className={styles.imageCredit}>{h.caption}</span>}</div>}
                <div className={h.image?styles.highlightText:''}><h3>{h.title}</h3><p>{h.text}</p></div>
              </article>)}
            </div>
            <p>Highlights describe the region, not guaranteed access or inclusions. Check a specific itinerary's actual visits and local conditions before planning. <a href="/photo-credits" className={styles.guideLink}>Photography credits</a></p>
          </section>
          {practical&&<section className={styles.practical} aria-labelledby="practical-heading"><p className={styles.kicker}>Before you travel</p><h2 id="practical-heading" className={styles.sectionTitle}>Plan with local knowledge.</h2>
  <div className={styles.practicalGrid}>
    <article><h3>When to go</h3><p>{practical.season}</p></article>
    <article><h3>Getting there</h3><p>{practical.access}</p></article>
    <article><h3>What to taste</h3><p>{practical.food}</p></article>
    <article><h3>Travel guidelines</h3><p>{practical.advice}</p></article>
  </div>
  <a className={styles.mapLink} href={destinationMapUrl(practical.map)} target="_blank" rel="noopener noreferrer">View {practical.map.split(',')[0]} on Google Maps <span aria-label="opens in a new tab">↗</span></a>
  {practical.nearby.length>0&&<div className={styles.nearby}><h3>Continue exploring nearby</h3><ul>{practical.nearby.map(place=><li key={place.slug}><a href={'/destinations/'+place.slug}>{place.name} →</a></li>)}</ul></div>}
  <div className={styles.guideFaq}><h3>Planning FAQs</h3><details><summary>How many days should I allow?</summary><p>{durationText?('The published demo routes here span '+durationText+' '+(durationText==='1'?'day':'days')+'. Use the individual schedules to choose a pace.'):'Explore the detailed itineraries below when available.'} This is a route range, not a universal recommended stay.</p></details><details><summary>Are opening hours, transport or meals guaranteed?</summary><p>No. Check with local authorities and operators before travel. Food suggestions are regional examples; included meals and stops are specified in each demo itinerary.</p></details></div>
  <details className={styles.sources}><summary>Official travel information sources</summary><ul>{practical.sources.map(ref=><li key={ref.url}><a href={ref.url} target="_blank" rel="noopener noreferrer">{ref.label} ↗</a></li>)}</ul><p>Reviewed January 2027. General guidance, not real-time transport, weather or availability.</p></details>
</section>}
<section className={styles.routes} id="routes"><p className={styles.kicker}>Actual routes in the catalogue</p><h2 className={styles.sectionTitle}>See how journeys connect.</h2>
            {!routes&&<CompactState kind="error" level={3} title="Routes unavailable" description="Published itineraries could not load. Retry or browse matching packages."><a href={'/destinations/'+slug}>Try again</a><a href={'/packages?destination='+slug}>Browse packages</a></CompactState>}
            {routes&&!routes.items.length&&<CompactState kind="empty" level={3} title="No matching routes" description="There are currently no published itineraries for this destination."><a href="/packages">Browse all packages</a></CompactState>}
            {routes?.items.map(tour=><article className={styles.route} key={tour.slug}>
              <div className="ri-wishlist-card-heading"><h3>{tour.title}</h3><WishlistHeart tour={tour} inline/></div><p className={styles.routeMeta}><strong>From {money(tour.price)} / person</strong> · Demo estimate</p><p className={styles.routeMeta}>{tour.days} {tour.days===1?'day':'days'} · starts in {tour.pickup}</p>
              {tour.route_stops?.length?<ol className={styles.routeTrack} aria-label="Listed itinerary route">{tour.route_stops.map((stop,i)=><li key={i} className={styles.stop}><i aria-hidden="true"/>{stop}</li>)}</ol>:<p className="text-muted my-3">Detailed stops are listed in the tour itinerary.</p>}
              <a href={'/packages/'+tour.slug}>Read this itinerary and compare tiers →</a>
            </article>)}
            <p className="text-muted text-sm mt-5">These are fictional demo catalogue routes. Published package pages show illustrative rates and exact included stops; nothing is reserved here.</p>
          </section>
        </div>
        <aside className={styles.aside}><p className={styles.kicker}>Plan this region</p><h2>Continue your discovery.</h2><p>{item.packages} {item.packages===1?'published demo itinerary':'published demo itineraries'} for this destination in the demo catalogue.</p>
          <dl className={styles.priceBlock}><dt>Starting demo estimate</dt><dd>{money(item.minimum)} <small>/ person</small></dd>{durationText&&<><dt>Published route length</dt><dd>{durationText} {durationText==="1"?"day":"days"}</dd></>}</dl><a className="ri-btn ri-btn-primary w-full" href={'/packages?destination='+slug}>Explore matching packages →</a>
          <a className="ri-btn ri-btn-outline w-full" href={'/services?destination='+slug}>Browse local services</a>
          <a className="ri-btn ri-btn-outline w-full" href="/planner">Find by dates & budget</a>
          <p>Prefer a custom journey? Choose your route and service preferences separately.</p>
          <a className={styles.guideLink} href="/customize">Customize a trip →</a>
        </aside>
      </div>
    </> : <CompactState kind="error" level={1} title="Destination unavailable" description="This guide could not load. Retry or browse another destination."><a href={'/destinations/'+slug}>Try again</a><a href="/destinations">Browse destinations</a></CompactState>}
  </main></>
}