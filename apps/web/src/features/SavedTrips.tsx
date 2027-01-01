'use client'
import {useLocale} from '@/lib/locale'
import {privateText} from './privateLocale'
import {useEffect,useRef,useState} from 'react'
import {Header} from '@/components/Header'
import {TravelPhoto} from '@/components/TravelPhoto'
import {money} from './tours'
import dynamic from 'next/dynamic'
import {visibleWishlist,type WishlistSort} from './wishlistView'
import styles from '../app/journey-tools.module.css'
import {useWishlist,WishlistHeart,Heart} from './Wishlist'
const ShareShortlist=dynamic(()=>import('./SharePlanningSummary').then(module=>module.ShareShortlist),{ssr:false,loading:()=> <button type='button' disabled className='ri-btn ri-btn-outline'>Share shortlist</button>})
const savedPhotos:Record<string,{destination:string,image?:string}>={
  'lake-cruise':{destination:'alappuzha',image:'kerala'},'canal-stay':{destination:'alappuzha',image:'kerala-hero'},
  'coffee-walk':{destination:'araku'},'hill-trails':{destination:'araku'},'old-city':{destination:'hyderabad'},'food-trail':{destination:'hyderabad'},
  'south-coastal-karnataka':{destination:'gokarna'},'south-mysuru-coorg':{destination:'mysuru'},'south-warangal-day':{destination:'warangal'},
  'south-vizag-araku':{destination:'vizag'},'south-kerala-circuit':{destination:'munnar'},'south-madurai-kodai':{destination:'madurai'},'south-rameswaram-loop':{destination:'rameswaram'},
}
export function SavedTrips() {
 const {locale,t}=useLocale();const tx=(english:string)=>privateText(locale,english)
  const {items,guestSlugs,status,busy,request,notice,mergeBrowser,refreshed,priceChanges} = useWishlist()
  const [region,setRegion]=useState('')
  const [duration,setDuration]=useState('')
  const [sort,setSort]=useState<WishlistSort>('recent')
  const visible=visibleWishlist(items,region,duration,sort,status==='guest')
  const activeFilters=Boolean(region||duration)
  const heading=useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (notice) heading.current?.focus() },[notice])
  return <>
    <Header/>
    <main lang={locale} id="main-content" tabIndex={-1} className={styles.shell}>
      <div className={styles.breadcrumb}><a href="/">{tx("Home")}</a><span aria-hidden="true">/</span><a href="/account">{tx("Your account")}</a><span aria-hidden="true">/</span><span>{tx("Wishlist")}</span></div>
      <section className={styles.wishHero}><div><p className={styles.kicker}>{tx("YOUR TRAVEL COLLECTION")}</p><h1>{locale==="te"?"మీకు నచ్చిన ప్రయాణాలు":<>Somewhere worth<br/> saving.</>}</h1><p>{tx("Keep the journeys that catch your eye together. Pick up when you're ready, review each route and make the right trip yours.")}</p><a href="/packages" className="ri-btn ri-btn-light">{t("Discover more journeys","మరిన్ని ప్రయాణాలు చూడండి")} →</a></div><div className={styles.wishPhoto}><TravelPhoto region="Karnataka" destination="gokarna" hero/><span>Coastal Karnataka · destination reference</span></div></section>
      {locale==="te"&&<p className={styles.muted}>కేటలాగ్ పేర్లు, ప్రయాణ వివరాలు ప్రస్తుతం ఇంగ్లీష్‌లో ఉన్నాయి.</p>}<div className="my-4 flex flex-wrap items-center justify-between gap-3"><p className={styles.muted}>{tx("Want separate lists for different trips?")}</p><a className="ri-btn ri-btn-outline" href="/collections">{tx("Travel collections")}</a></div><div className={styles.wishHeading}><div><p className={styles.kicker}>{tx("YOUR SHORTLIST")}</p><h2 ref={heading} tabIndex={-1}>{tx("Saved journeys")}</h2></div>{(status==='ready'||status==='guest')&&<span>{items.length} {tx(items.length===1?'journey':'journeys')} saved</span>}</div>
      {status==='loading'&&<div className={styles.status} role="status">Loading your saved journeys…</div>}
      {status==='guest'&&<section className={styles.wishEmpty}><div className={styles.emptyHeart}><Heart/></div><h3>{tx(guestSlugs.length?'Your browser shortlist':'Keep the places you love.')}</h3><p>{tx(guestSlugs.length?'These journeys are saved only in this browser. Sign in when you want them added to your account for later.':'Tap the heart on any package to save it here without an account. Sign in any time to keep your collection across visits.')}</p><div className={styles.actionRow}><a className="ri-btn ri-btn-primary" href="/login?returnTo=%2Fwishlist">{tx(guestSlugs.length?'Sign in & keep my shortlist':'Sign in')}</a><a className="ri-btn ri-btn-outline" href="/packages">{tx("Explore tour packages")}</a></div></section>}
      {status==='ready'&&guestSlugs.length>0&&<section className={styles.status}><p>{t(guestSlugs.length+" journeys are still saved only in this browser. Add them to this account?",guestSlugs.length+" ప్రయాణాలు ఇంకా ఈ బ్రౌజర్‌లో మాత్రమే ఉన్నాయి. ఈ ఖాతాలో జోడించాలా?")}</p><button className="ri-btn ri-btn-primary mt-3" disabled={busy} onClick={mergeBrowser}>{tx("Add browser shortlist to my account")}</button></section>}
      {status==='error'&&<section className={styles.wishEmpty} role="alert"><h3>{tx("We couldn't load your wishlist.")}</h3><p>{tx("Your saved trips may still be in your account. Try again.")}</p><button className="ri-btn ri-btn-primary" disabled={busy} onClick={()=>request()}>{tx("Retry wishlist")}</button></section>}
      {status==='guest'&&guestSlugs.some(slug=>!items.some(item=>item.slug===slug))&&<div className={styles.status}><p>{tx("Some saved journey details are currently unavailable.")}</p>{guestSlugs.filter(slug=>!items.some(item=>item.slug===slug)).map(slug=><div key={slug} className="flex flex-wrap items-center justify-between gap-3 mt-3"><span>{slug.replaceAll('-',' ')}</span><button className="ri-btn ri-btn-outline" type="button" disabled={busy} onClick={()=>request({slug,saved:false})}>{tx("Remove saved journey")}</button></div>)}</div>}
      {status==='ready'&&!items.length&&<section className={styles.wishEmpty}><div className={styles.emptyHeart}><Heart/></div><h3>{tx("Your next adventure awaits.")}</h3><p>{tx("Save a trip from its package page to build a shortlist. Open a saved package to review its tiers and compare genuinely similar trips when available.")}</p><div className={styles.actionRow}><a className="ri-btn ri-btn-primary" href="/packages">{t("Explore journeys","ప్రయాణాలు చూడండి")} →</a><a className="ri-btn ri-btn-outline" href="/planner">{tx("Find a trip")}</a></div></section>}
      {(status==='ready'||status==='guest')&&items.length>0&&<>
        <p className={styles.muted}>{tx(status==='guest'?'This browser shortlist does not create a reservation.':'Your saved journeys are private.')} {tx("Open a package to review tiers and related trips. Rates are illustrative per person; no reservation is made.")}</p>
        <div className="flex flex-wrap justify-end my-3"><ShareShortlist items={items}/></div>
        <section className={styles.wishControls} aria-label={tx("Filter and sort saved journeys")}>
          <label>{tx("Region")}<select value={region} onChange={e=>setRegion(e.target.value)} className={styles.field}><option value="">{tx("All regions")}</option>{[...new Set(items.map(item=>item.region))].sort().map(r=><option key={r} value={r}>{tx(r)}</option>)}</select></label>
          <label>{tx("Trip length")}<select value={duration} onChange={e=>setDuration(e.target.value)} className={styles.field}><option value="">{tx("Any duration")}</option>{[...new Set(items.map(item=>item.days))].sort((a,b)=>a-b).map(days=><option key={days} value={days}>{days} {tx(days===1?'day':'days')}</option>)}</select></label>
          <label>{tx("Sort by")}<select value={sort} onChange={e=>setSort(e.target.value as WishlistSort)} className={styles.field}><option value="recent">{tx("Recently saved")}</option><option value="price-low">{tx("Price: low to high")}</option><option value="price-high">{tx("Price: high to low")}</option><option value="shortest">{tx("Shortest journeys")}</option></select></label>
          <button type="button" className="ri-btn ri-btn-outline" disabled={busy} onClick={()=>request()}>{busy?'Refreshing…':'Refresh prices'}</button>
        </section>
        <p className={styles.muted} role="status">{visible.length} of {items.length} saved journeys shown{refreshed?' · Published rates checked '+new Date(refreshed).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}):''}. Current indicative catalogue estimates, not locked rates.</p>
        {activeFilters&&<button type="button" className={styles.textButton} onClick={()=>{setRegion('');setDuration('')}}>{tx("Clear filters")}</button>}
        {!visible.length&&<div className={styles.emptyState}><h3>{tx("No saved journeys match these filters.")}</h3><button className="ri-btn ri-btn-outline mt-3" type="button" onClick={()=>{setRegion('');setDuration('')}}>{tx("Show all saved journeys")}</button></div>}
        <ul className={styles.resultGrid}>{visible.map(item=>{
          const photo=savedPhotos[item.slug]
          return <li key={item.slug} className={styles.tripCard}>
            <div className={styles.cardPhoto}><a aria-label={'View '+item.title} href={'/packages/'+item.slug}><TravelPhoto region={item.region} destination={photo?.destination} imageKey={photo?.image}/></a><span>{item.days} {item.days===1?'day':'days'}</span><WishlistHeart tour={item}/></div>
            <div className={styles.cardBody}><p className={styles.kicker}>{item.region}</p><h3><a href={'/packages/'+item.slug}>{item.title}</a></h3><p className={styles.muted}>{tx("Starts in")} {item.pickup}</p><div className={styles.resultPrice}><small>From · indicative per person</small><strong>{money(item.price)}</strong>{priceChanges[item.slug]!==undefined&&<span role="status">{tx("Updated since last check: was")} {money(priceChanges[item.slug])}</span>}</div><a className="ri-btn ri-btn-primary w-full" href={'/packages/'+item.slug}>{t("Explore tour & tiers","టూర్, టియర్లు చూడండి")} →</a></div>
          </li>
        })}</ul>

      </>}
      <section className={styles.bottomBanner}><div><p className={styles.kicker}>{tx("NEED INSPIRATION?")}</p><h2>{tx("Find a journey that fits.")}</h2><p>{tx("Tell us your trip length, travel group and budget to discover eligible tours.")}</p></div><a className="ri-btn ri-btn-light" href="/planner">{t("Open trip finder","ట్రిప్ ఫైండర్ తెరవండి")} →</a></section>
    </main>
  </>
}