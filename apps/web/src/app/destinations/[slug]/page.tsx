import { notFound } from 'next/navigation'
import { Header } from '@/components/Header'
import { TravelPhoto } from '@/components/TravelPhoto'
import { destinationGuides, knownRegion, regionStories } from '@/features/destinationGuide'
import type { CatalogPage, Destination } from '../../../../../../contracts/catalog'
import styles from '../destination-guide.module.css'

export default async function Place({params}:{params:Promise<{slug:string}>}) {
  const {slug} = await params
  if (slug.length>80 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) notFound()
  const [response,catalogue]=await Promise.all([
    fetch('http://127.0.0.1:4000/destinations/'+slug,{cache:'no-store',signal:AbortSignal.timeout(6000)}).catch(()=>null),
    fetch('http://127.0.0.1:4000/packages?destination='+slug+'&limit=24&view=cards',{cache:'no-store',signal:AbortSignal.timeout(6000)}).catch(()=>null)
  ])
  if (response?.status===404) notFound()
  const item:Destination|null = response?.ok ? await response.json() : null
  const guides=destinationGuides[slug], region=item?knownRegion(item.region):undefined
  const routes:CatalogPage|null=catalogue?.ok?await catalogue.json():null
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
          <section className={styles.routes} id="routes"><p className={styles.kicker}>Actual routes in the catalogue</p><h2 className={styles.sectionTitle}>See how journeys connect.</h2>
            {!routes&&<div className={styles.error} role="status">Published routes could not be loaded. <a className={styles.guideLink} href={'/destinations/'+slug}>Retry guide</a> or browse packages below.</div>}
            {routes&&!routes.items.length&&<p className="text-muted my-4">No published itineraries match this destination currently.</p>}
            {routes?.items.map(tour=><article className={styles.route} key={tour.slug}>
              <h3>{tour.title}</h3><p className={styles.routeMeta}>{tour.days} {tour.days===1?'day':'days'} · starts in {tour.pickup}</p>
              {tour.route_stops?.length?<ol className={styles.routeTrack} aria-label="Listed itinerary route">{tour.route_stops.map((stop,i)=><li key={i} className={styles.stop}><i aria-hidden="true"/>{stop}</li>)}</ol>:<p className="text-muted my-3">Detailed stops are listed in the tour itinerary.</p>}
              <a href={'/packages/'+tour.slug}>Read this itinerary and compare tiers →</a>
            </article>)}
            <p className="text-muted text-sm mt-5">These are fictional demo catalogue routes. Published package pages show illustrative rates and exact included stops; nothing is reserved here.</p>
          </section>
        </div>
        <aside className={styles.aside}><p className={styles.kicker}>Plan this region</p><h2>Continue your discovery.</h2><p>{item.packages} {item.packages===1?'published demo itinerary':'published demo itineraries'} for this destination in the demo catalogue.</p>
          <a className="ri-btn ri-btn-primary w-full" href={'/packages?destination='+slug}>Explore matching packages →</a>
          <a className="ri-btn ri-btn-outline w-full" href={'/services?destination='+slug}>Browse local services</a>
          <a className="ri-btn ri-btn-outline w-full" href="/planner">Find by dates & budget</a>
          <p>Prefer a custom journey? Choose your route and service preferences separately.</p>
          <a className={styles.guideLink} href="/customize">Customize a trip →</a>
        </aside>
      </div>
    </> : <div className={styles.error} role="alert">Destination unavailable. <a className={styles.guideLink} href={'/destinations/'+slug}>Retry</a></div>}
  </main></>
}