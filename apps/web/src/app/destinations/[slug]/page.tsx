import {localApiBase} from '@/lib/localApiBase'
import {WishlistHeart} from '@/features/Wishlist'
import { notFound } from 'next/navigation'
import {previewMetadata} from '@/lib/previewMetadata'
import { Header } from '@/components/Header'
import {CompactState} from '@/components/CompactState'
import { TravelPhoto } from '@/components/TravelPhoto'
import { DestinationGallery } from '@/features/DestinationGallery'
import { DestinationText } from '@/features/DestinationText'
import {destinationLocale} from '@/features/destinationLocale'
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
  const translated=destinationLocale[slug]
  const durations=routes?.items.map(tour=>tour.days).filter(days=>Number.isInteger(days)&&days>0)??[]
  const durationText=durations.length&&routes&&routes.total===routes.items.length ? (Math.min(...durations)===Math.max(...durations)?String(durations[0]):Math.min(...durations)+"–"+Math.max(...durations)) : null
  return <><Header/><main id="main-content" tabIndex={-1} className={styles.shell} lang="en">
    <div className={styles.crumb}><a href="/"><DestinationText en={"Home"} te={"\u0c39\u0c4b\u0c2e\u0c4d"}/></a><span aria-hidden="true">/</span><a href="/destinations"><DestinationText en={"Destinations"} te={"\u0c17\u0c2e\u0c4d\u0c2f\u0c38\u0c4d\u0c25\u0c3e\u0c28\u0c3e\u0c32\u0c41"}/></a>{item&&<><span aria-hidden="true">/</span><span>{item.place}</span></>}</div>
    {item ? <>
      <section className={styles.detailHero}>
        <div className={styles.detailHeroText}><p className={styles.kicker}>{item.region} · DESTINATION GUIDE</p><h1>{item.place}</h1><h2 className={styles.sectionTitle}>{guides&&translated?<DestinationText en={guides.headline} te={translated[0]}/>:guides?.headline||'Discover this part of South India'}</h2><p className="mt-4">{guides&&translated?<DestinationText en={guides.intro} te={translated[1]}/>:guides?.intro||'Get to know the destination through the published tour routes in our demo catalogue.'}</p><div className={styles.tags}>{guides?.tags.map(tag=><span key={tag}>{tag}</span>)}</div></div>
        {guides&&region&&<DestinationGallery slug={slug} region={region} place={item.place}/>}
      </section>
      <div className={styles.detailGrid}>
        <div>
          <section className={styles.detailSection}><p className={styles.kicker}><DestinationText en={"What to explore"} te={"\u0c0f\u0c02 \u0c1a\u0c42\u0c21\u0c3e\u0c32\u0c3f"}/></p><h2><DestinationText en={"Discover the character of this place."} te={"\u0c08 \u0c2a\u0c4d\u0c30\u0c26\u0c47\u0c36 \u0c2a\u0c4d\u0c30\u0c24\u0c4d\u0c2f\u0c47\u0c15\u0c24\u0c28\u0c41 \u0c24\u0c46\u0c32\u0c41\u0c38\u0c41\u0c15\u0c4b\u0c02\u0c21\u0c3f."}/></h2>
            {region&&<p>{regionStories[region].description}</p>}
            <div className={styles.highlightGrid}>
              {guides?.highlights.map(h=><article className={styles.highlight} key={h.title}>
                {h.image&&region&&<div className={styles.visual}><TravelPhoto region={region} imageKey={h.image}/>{h.caption&&<span className={styles.imageCredit}>{h.caption}</span>}</div>}
                <div className={h.image?styles.highlightText:''}><h3>{h.title}</h3><p>{h.text}</p></div>
              </article>)}
            </div>
            <p>Highlights describe the region, not guaranteed access or inclusions. Check a specific itinerary's actual visits and local conditions before planning. <a href="/photo-credits" className={styles.guideLink}><DestinationText en={"Photography credits"} te={"\u0c2b\u0c4b\u0c1f\u0c4b\u0c32 \u0c35\u0c3f\u0c35\u0c30\u0c3e\u0c32\u0c41"}/></a></p>
          </section>
          {practical&&<section className={styles.practical} aria-labelledby="practical-heading"><p className={styles.kicker}><DestinationText en={"Before you travel"} te={"\u0c2a\u0c4d\u0c30\u0c2f\u0c3e\u0c23\u0c3e\u0c28\u0c3f\u0c15\u0c3f \u0c2e\u0c41\u0c02\u0c26\u0c41"}/></p><h2 id="practical-heading" className={styles.sectionTitle}><DestinationText en={"Plan with local knowledge."} te={"\u0c38\u0c4d\u0c25\u0c3e\u0c28\u0c3f\u0c15 \u0c38\u0c2e\u0c3e\u0c1a\u0c3e\u0c30\u0c02\u0c24\u0c4b \u0c2a\u0c4d\u0c30\u0c23\u0c3e\u0c33\u0c3f\u0c15 \u0c1a\u0c47\u0c38\u0c41\u0c15\u0c4b\u0c02\u0c21\u0c3f."}/></h2>
  <div className={styles.practicalGrid}>
    <article><h3><DestinationText en={"When to go"} te={"\u0c0e\u0c2a\u0c4d\u0c2a\u0c41\u0c21\u0c41 \u0c35\u0c46\u0c33\u0c4d\u0c32\u0c3e\u0c32\u0c3f"}/></h3><p>{translated?<DestinationText en={practical.season} te={translated[2]}/>:practical.season}</p></article>
    <article><h3><DestinationText en={"Getting there"} te={"\u0c0e\u0c32\u0c3e \u0c1a\u0c47\u0c30\u0c3e\u0c32\u0c3f"}/></h3><p>{translated?<DestinationText en={practical.access} te={translated[3]}/>:practical.access}</p></article>
    <article><h3><DestinationText en={"What to taste"} te={"\u0c0f\u0c02 \u0c30\u0c41\u0c1a\u0c3f \u0c1a\u0c42\u0c21\u0c3e\u0c32\u0c3f"}/></h3><p>{translated?<DestinationText en={practical.food} te={translated[4]}/>:practical.food}</p></article>
    <article><h3><DestinationText en={"Travel guidelines"} te={"\u0c2a\u0c4d\u0c30\u0c2f\u0c3e\u0c23 \u0c38\u0c42\u0c1a\u0c28\u0c32\u0c41"}/></h3><p>{translated?<DestinationText en={practical.advice} te={translated[5]}/>:practical.advice}</p></article>
  </div>
  <a className={styles.mapLink} href={destinationMapUrl(practical.map)} target="_blank" rel="noopener noreferrer">View {practical.map.split(',')[0]} on Google Maps <span aria-label="opens in a new tab">↗</span></a>
  {practical.nearby.length>0&&<div className={styles.nearby}><h3><DestinationText en={"Continue exploring nearby"} te={"\u0c38\u0c2e\u0c40\u0c2a \u0c2a\u0c4d\u0c30\u0c26\u0c47\u0c36\u0c3e\u0c32\u0c28\u0c41 \u0c1a\u0c42\u0c21\u0c02\u0c21\u0c3f"}/></h3><ul>{practical.nearby.map(place=><li key={place.slug}><a href={'/destinations/'+place.slug}>{place.name} →</a></li>)}</ul></div>}
  <div className={styles.guideFaq}><h3><DestinationText en={"Planning FAQs"} te={"\u0c2a\u0c4d\u0c30\u0c23\u0c3e\u0c33\u0c3f\u0c15 \u0c2a\u0c4d\u0c30\u0c36\u0c4d\u0c28\u0c32\u0c41"}/></h3><details><summary><DestinationText en={"How many days should I allow?"} te={"\u0c0e\u0c28\u0c4d\u0c28\u0c3f \u0c30\u0c4b\u0c1c\u0c41\u0c32\u0c41 \u0c15\u0c47\u0c1f\u0c3e\u0c2f\u0c3f\u0c02\u0c1a\u0c3e\u0c32\u0c3f?"}/></summary><p>{durationText?('The published demo routes here span '+durationText+' '+(durationText==='1'?'day':'days')+'. Use the individual schedules to choose a pace.'):'Explore the detailed itineraries below when available.'} This is a route range, not a universal recommended stay.</p></details><details><summary><DestinationText en={"Are opening hours, transport or meals guaranteed?"} te={"\u0c2a\u0c4d\u0c30\u0c35\u0c47\u0c36 \u0c38\u0c2e\u0c2f\u0c3e\u0c32\u0c41, \u0c30\u0c35\u0c3e\u0c23\u0c3e, \u0c2d\u0c4b\u0c1c\u0c28\u0c3e\u0c28\u0c3f\u0c15\u0c3f \u0c39\u0c3e\u0c2e\u0c40 \u0c09\u0c02\u0c26\u0c3e?"}/></summary><p><DestinationText en={"No. Check with local authorities and operators before travel. Food suggestions are regional examples; included meals and stops are specified in each demo itinerary."} te={"\u0c32\u0c47\u0c26\u0c41. \u0c2a\u0c4d\u0c30\u0c2f\u0c3e\u0c23\u0c3e\u0c28\u0c3f\u0c15\u0c3f \u0c2e\u0c41\u0c02\u0c26\u0c41 \u0c38\u0c4d\u0c25\u0c3e\u0c28\u0c3f\u0c15 \u0c05\u0c27\u0c3f\u0c15\u0c3e\u0c30\u0c41\u0c32\u0c24\u0c4b, \u0c06\u0c2a\u0c30\u0c47\u0c1f\u0c30\u0c4d\u0c32\u0c24\u0c4b \u0c28\u0c3f\u0c30\u0c4d\u0c27\u0c3e\u0c30\u0c3f\u0c02\u0c1a\u0c41\u0c15\u0c4b\u0c02\u0c21\u0c3f. \u0c06\u0c39\u0c3e\u0c30 \u0c38\u0c42\u0c1a\u0c28\u0c32\u0c41 \u0c2a\u0c4d\u0c30\u0c3e\u0c02\u0c24\u0c40\u0c2f \u0c09\u0c26\u0c3e\u0c39\u0c30\u0c23\u0c32\u0c41 \u0c2e\u0c3e\u0c24\u0c4d\u0c30\u0c2e\u0c47."}/></p></details></div>
  <details className={styles.sources}><summary><DestinationText en={"Official travel information sources"} te={"\u0c05\u0c27\u0c3f\u0c15\u0c3e\u0c30\u0c3f\u0c15 \u0c2a\u0c4d\u0c30\u0c2f\u0c3e\u0c23 \u0c38\u0c2e\u0c3e\u0c1a\u0c3e\u0c30\u0c02"}/></summary><ul>{practical.sources.map(ref=><li key={ref.url}><a href={ref.url} target="_blank" rel="noopener noreferrer">{ref.label} ↗</a></li>)}</ul><p>Reviewed January 2027. General guidance, not real-time transport, weather or availability.</p></details>
</section>}
<section className={styles.routes} id="routes"><p className={styles.kicker}><DestinationText en={"Actual routes in the catalogue"} te={"\u0c15\u0c47\u0c1f\u0c32\u0c3e\u0c17\u0c4d\u200c\u0c32\u0c4b \u0c2a\u0c4d\u0c30\u0c1a\u0c41\u0c30\u0c3f\u0c02\u0c1a\u0c3f\u0c28 \u0c2e\u0c3e\u0c30\u0c4d\u0c17\u0c3e\u0c32\u0c41"}/></p><h2 className={styles.sectionTitle}><DestinationText en={"See how journeys connect."} te={"\u0c2a\u0c4d\u0c30\u0c2f\u0c3e\u0c23 \u0c2e\u0c3e\u0c30\u0c4d\u0c17\u0c3e\u0c32\u0c41 \u0c0e\u0c32\u0c3e \u0c15\u0c32\u0c41\u0c38\u0c4d\u0c24\u0c3e\u0c2f\u0c4b \u0c1a\u0c42\u0c21\u0c02\u0c21\u0c3f."}/></h2>
            {!routes&&<CompactState kind="error" level={3} title="Routes unavailable" description="Published itineraries could not load. Retry or browse matching packages."><a href={'/destinations/'+slug}>Try again</a><a href={'/packages?destination='+slug}>Browse packages</a></CompactState>}
            {routes&&!routes.items.length&&<CompactState kind="empty" level={3} title="No matching routes" description="There are currently no published itineraries for this destination."><a href="/packages">Browse all packages</a></CompactState>}
            {routes?.items.map(tour=><article className={styles.route} key={tour.slug}>
              <div className="ri-wishlist-card-heading"><h3>{tour.title}</h3><WishlistHeart tour={tour} inline/></div><p className={styles.routeMeta}><strong>From {money(tour.price)} / person</strong> · Demo estimate</p><p className={styles.routeMeta}>{tour.days} {tour.days===1?'day':'days'} · starts in {tour.pickup}</p>
              {tour.route_stops?.length?<ol className={styles.routeTrack} aria-label="Listed itinerary route">{tour.route_stops.map((stop,i)=><li key={i} className={styles.stop}><i aria-hidden="true"/>{stop}</li>)}</ol>:<p className="text-muted my-3">Detailed stops are listed in the tour itinerary.</p>}
              <a href={'/packages/'+tour.slug}>Read this itinerary and compare tiers →</a>
            </article>)}
            <p className="text-muted text-sm mt-5"><DestinationText en={"These are fictional demo catalogue routes. Published package pages show illustrative rates and exact included stops; nothing is reserved here."} te={"\u0c07\u0c35\u0c3f \u0c15\u0c32\u0c4d\u0c2a\u0c3f\u0c24 \u0c21\u0c46\u0c2e\u0c4b \u0c2e\u0c3e\u0c30\u0c4d\u0c17\u0c3e\u0c32\u0c41. \u0c2a\u0c4d\u0c2f\u0c3e\u0c15\u0c47\u0c1c\u0c40 \u0c2a\u0c47\u0c1c\u0c40\u0c32\u0c32\u0c4b \u0c28\u0c2e\u0c42\u0c28\u0c3e \u0c27\u0c30\u0c32\u0c41, \u0c2a\u0c4d\u0c30\u0c26\u0c47\u0c36\u0c3e\u0c32\u0c41 \u0c09\u0c02\u0c1f\u0c3e\u0c2f\u0c3f; \u0c07\u0c15\u0c4d\u0c15\u0c21 \u0c28\u0c3f\u0c1c\u0c2e\u0c48\u0c28 \u0c30\u0c3f\u0c1c\u0c30\u0c4d\u0c35\u0c47\u0c37\u0c28\u0c4d \u0c1c\u0c30\u0c17\u0c26\u0c41."}/></p>
          </section>
        </div>
        <aside className={styles.aside}><p className={styles.kicker}><DestinationText en={"Plan this region"} te={"\u0c08 \u0c2a\u0c4d\u0c30\u0c3e\u0c02\u0c24\u0c3e\u0c28\u0c4d\u0c28\u0c3f \u0c2a\u0c4d\u0c32\u0c3e\u0c28\u0c4d \u0c1a\u0c47\u0c2f\u0c02\u0c21\u0c3f"}/></p><h2><DestinationText en={"Continue your discovery."} te={"\u0c2e\u0c40 \u0c05\u0c28\u0c4d\u0c35\u0c47\u0c37\u0c23 \u0c15\u0c4a\u0c28\u0c38\u0c3e\u0c17\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f."}/></h2><p>{item.packages} {item.packages===1?'published demo itinerary':'published demo itineraries'} for this destination in the demo catalogue.</p>
          <dl className={styles.priceBlock}><dt><DestinationText en={"Starting demo estimate"} te={"\u0c2a\u0c4d\u0c30\u0c3e\u0c30\u0c02\u0c2d \u0c21\u0c46\u0c2e\u0c4b \u0c27\u0c30 \u0c05\u0c02\u0c1a\u0c28\u0c3e"}/></dt><dd>{money(item.minimum)} <small>/ person</small></dd>{durationText&&<><dt><DestinationText en={"Published route length"} te={"\u0c2a\u0c4d\u0c30\u0c1a\u0c41\u0c30\u0c3f\u0c02\u0c1a\u0c3f\u0c28 \u0c2a\u0c4d\u0c30\u0c2f\u0c3e\u0c23 \u0c35\u0c4d\u0c2f\u0c35\u0c27\u0c3f"}/></dt><dd>{durationText} {durationText==="1"?"day":"days"}</dd></>}</dl><a className="ri-btn ri-btn-primary w-full" href={'/packages?destination='+slug}>Explore matching packages →</a>
          <a className="ri-btn ri-btn-outline w-full" href={'/services?destination='+slug}><DestinationText en={"Browse local services"} te={"\u0c38\u0c4d\u0c25\u0c3e\u0c28\u0c3f\u0c15 \u0c38\u0c47\u0c35\u0c32\u0c28\u0c41 \u0c1a\u0c42\u0c21\u0c02\u0c21\u0c3f"}/></a>
          <a className="ri-btn ri-btn-outline w-full" href="/planner"><DestinationText en={"Find by dates & budget"} te={"\u0c24\u0c47\u0c26\u0c40\u0c32\u0c41, \u0c2c\u0c21\u0c4d\u0c1c\u0c46\u0c1f\u0c4d \u0c06\u0c27\u0c3e\u0c30\u0c02\u0c17\u0c3e \u0c35\u0c46\u0c24\u0c15\u0c02\u0c21\u0c3f"}/></a>
          <p>Prefer a custom journey? Choose your route and service preferences separately.</p>
          <a className={styles.guideLink} href="/customize">Customize a trip →</a>
        </aside>
      </div>
    </> : <CompactState kind="error" level={1} title="Destination unavailable" description="This guide could not load. Retry or browse another destination."><a href={'/destinations/'+slug}>Try again</a><a href="/destinations">Browse destinations</a></CompactState>}
  </main></>
}