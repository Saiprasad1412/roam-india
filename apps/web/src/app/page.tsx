'use client'

import { useEffect,useState } from 'react'
import { Header } from '../components/Header'
import { TravelPhoto } from '../components/TravelPhoto'
import { DestinationGrid } from '../features/DestinationGrid'
import { money, type Tour } from '../features/tours'

const services=[['/hotels','Stay','Hotels & homestays','Find the right kind of stay.'],['/restaurants','Taste','Food & restaurants','Explore local dining.'],['/transport','Move','Transport','Browse local travel options.'],['/guides','Discover','Local guides','Discover experiences and guides.']] as const

function Featured(){
  const [items,setItems]=useState<Tour[]>()
  const [failed,setFailed]=useState(false)
  const [retry,setRetry]=useState(0)
  useEffect(()=>{
    const c=new AbortController()
    setFailed(false);setItems(undefined)
    fetch('/api/packages?limit=24&view=cards',{cache:'no-store',signal:c.signal}).then(async r=>{
      if(!r.ok)throw Error()
      const data=await r.json()
      if(!Array.isArray(data.items))throw Error()
      if(!c.signal.aborted){const list:Tour[]=data.items;const chosen=['south-vizag-araku','south-coastal-karnataka','south-kerala-circuit'].map(slug=>list.find(t=>t.slug===slug)).filter((t):t is Tour=>!!t);setItems([...chosen,...list.filter(t=>!chosen.some(c=>c.id===t.id))].slice(0,3))}
    }).catch(()=>{if(!c.signal.aborted)setFailed(true)})
    return()=>c.abort()
  },[retry])
  if(failed)return <div className="ri-empty"><p role="alert">Packages are temporarily unavailable.</p><button className="ri-btn ri-btn-outline" onClick={()=>setRetry(x=>x+1)}>Try again</button></div>
  if(!items)return <p className="ri-loading" role="status">Loading featured packages…</p>
  if(!items.length)return <div className="ri-empty">No packages are currently listed.</div>
  return <div className="ri-grid-three">{items.map(t=><a className="ri-feature-card" key={t.id} href={'/packages/'+t.slug}>
    <div className="relative aspect-[1.65] overflow-hidden"><TravelPhoto region={t.region} destination={t.destination} imageKey={t.image_key}/><span className="ri-photo-chip">{t.days} day trip</span></div>
    <div className="ri-card-body">
      <p className="ri-eyebrow">{t.region}</p><h3>{t.title}</h3><p className="ri-muted text-sm">{t.route_stops?.join(" → ")||t.place}</p>
      <div className="ri-card-bottom"><span><strong>{money(t.price)}</strong><small> / person</small></span><span className="ri-arrow" aria-hidden="true">↗</span></div>
    </div>
  </a>)}</div>
}

export default function Home() {
  return <div><Header/><main id="main-content" tabIndex={-1}>
    <section className="ri-hero">
      <div className="ri-hero-media"><TravelPhoto region="Kerala" hero/></div>
      <div className="ri-hero-shade"/>
      <div className="ri-hero-content">
        <p className="ri-hero-tag"><span/> EXPLORE SOUTH INDIA</p>
        <h1>The South is<br/> <em>calling.</em></h1>
        <p>Sunlit shores, misty hills and centuries of culture. Explore thoughtfully planned journeys across South India.</p>
        <div className="ri-hero-actions"><a href="/planner" className="ri-btn ri-btn-glass">Not sure where to go? Explore trip finder <span aria-hidden="true">→</span></a></div>
        <p className="ri-hero-caption">Kerala backwaters · Destination photography</p>
      </div>
    </section>
    <div className="ri-shell ri-home-search">
      <form role="search" action="/packages" method="get" className="ri-search-card">
        <label><span>Where to?</span><input name="q" type="search" maxLength={100} placeholder="City, state or destination"/></label>
        <label><span>Trip duration</span><select name="days" defaultValue=""><option value="">Any duration</option>{[1,2,3,4,5,6,7].map(n=><option value={n} key={n}>{n} {n===1?"day":"days"}</option>)}</select></label>
        <label><span>Budget per person</span><select name="budget" defaultValue=""><option value="">Any budget</option>{[5000,10000,15000,20000,30000].map(n=><option value={n} key={n}>Up to {money(n)}</option>)}</select></label>
        <button className="ri-btn ri-btn-primary" type="submit"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>Find my trip</button>
      </form>

    </div>
    <div className="ri-shell ri-section-stack ri-home-editorial">
      <section id="destinations" tabIndex={-1} className="scroll-mt-24">
        <div className="ri-section-heading"><div><p className="ri-eyebrow">Find your kind of escape</p><h2>Find your next escape</h2><p>From quiet backwaters to hill retreats and city heritage.</p></div><a href="/destinations" className="ri-btn ri-btn-outline">All destinations ↗</a></div>
        <DestinationGrid preview/>
      </section>
      <section><div className="ri-section-heading"><div><p className="ri-eyebrow">Start with inspiration</p><h2>Journeys worth taking</h2><p>From coastal escapes to winding hill roads. Compare three travel styles on each itinerary.</p></div><a className="ri-btn ri-btn-outline" href="/packages">View all packages ↗</a></div><Featured/></section>
      <section className="ri-group-banner"><div><p className="ri-eyebrow">Shared adventures</p><h2>Go solo. Travel together.</h2><p>Join scheduled small-group departures. Each batch is confirmed only when every seat is reserved.</p><a href="/group-departures" className="ri-btn ri-btn-light">Explore group trips <span aria-hidden="true">→</span></a></div><div className="ri-group-banner-media"><TravelPhoto region="Karnataka" imageKey="gokarna"/></div></section><section><div className="ri-section-heading"><div><p className="ri-eyebrow">Make the trip yours</p><h2>More than a tour</h2><p>Explore the services that shape your experience.</p></div><a href="/services" className="ri-btn ri-btn-outline">All services ↗</a></div><div className="ri-services-grid">{services.map(([href,kicker,title,desc])=><a key={href} href={href} className="ri-service-card"><span className="ri-eyebrow">{kicker}</span><h3>{title}</h3><p>{desc}</p><span className="ri-arrow" aria-hidden="true">↗</span></a>)}</div></section>
      <section id="guide" tabIndex={-1} className="ri-plan-panel scroll-mt-24">
        <div><p className="ri-eyebrow">A better way to plan</p><h2>Your itinerary, your pace.</h2><p>Choose a route, set your budget, and pick only the services you need. Your custom plan stays separate from curated packages.</p><a href="/planner" className="ri-btn ri-btn-light">Try the trip planner ↗</a></div>
        <ol>{[['01','Discover','Search by destination, duration and budget.'],['02','Compare','Compare travel tiers and genuinely related routes when available.'],['03','Customize','Choose your dates and preferences before demo checkout.']].map(([n,title,body])=><li key={n}><span>{n}</span><div><h3>{title}</h3><p>{body}</p></div></li>)}</ol>
      </section>
    </div>

    </main></div>
}
