'use client'
import {deadlineRead} from '@/lib/deadlineRead'

import { useEffect, useState } from 'react'
import type { Destination } from '../../../../contracts/catalog'
import { DestinationCard, TravelPhoto } from '../components/TravelPhoto'
import {CompactState} from '../components/CompactState'
import { money } from './tours'
import { destinationGuides, experiences, knownRegion, regions, regionStories, type Experience } from './destinationGuide'
import styles from '../app/destinations/destination-guide.module.css'

export function DestinationGrid({preview=false,page=1}:{preview?:boolean,page?:number}) {
  const [data,setData] = useState<{items:Destination[],more:boolean}>()
  const [error,setError] = useState(false)
  const [retry,refresh] = useState(0)
  const [experience,setExperience] = useState<Experience|''>('')
  useEffect(()=>{
    const controller = new AbortController()
    const {signal} = controller
    deadlineRead('/api/destinations?page='+page+'&limit='+12,{signal,cache:'no-store'},async response=>{
        if (!response.ok) throw Error()
        const result = await response.json()
        if(!Array.isArray(result.items)||typeof result.more!=="boolean")throw Error()
        if (!signal.aborted) {setData(result);setError(false)}
      }).catch(()=>{if (!signal.aborted) setError(true)})
    return ()=>controller.abort()
  },[page,preview,retry])
  useEffect(()=>{
    if(preview||!data||!/^#region-[0-4]$/.test(location.hash))return
    const frame=requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView({block:'start'}))
    return()=>cancelAnimationFrame(frame)
  },[data,preview])
  if(error)return <CompactState kind="error" level={3} title="Destinations unavailable" description="The destination catalogue could not load."><button type="button" onClick={()=>{setError(false);setData(undefined);refresh(n=>n+1)}}>Try again</button></CompactState>
  if(!data)return <CompactState kind="loading" level={3} title="Loading destinations" description="Fetching current published destination guides."/>
  const visible=preview?data.items.filter((item,i,all)=>all.findIndex(x=>x.region===item.region)===i).slice(0,5):data.items
  if(preview)return <>
    {visible.length ? <div className="ri-home-destinations">
      {visible.map(item=><DestinationCard key={item.slug} item={item}/>)}
    </div> : <CompactState kind="empty" level={3} title="No destinations found" description="See the destination catalogue for other published guides."><a href="/destinations">Browse all destinations</a></CompactState>}
    <div className="mt-6 flex gap-6 text-brand underline">
      {page>1 && <a href={'?page='+(page-1)}>Previous destinations</a>}
      {(data.more||data.items.length>visible.length)&&page<10000&&<a href="/destinations">All destinations</a>}
    </div>
  </>
  const matching=visible.filter(item=>!experience||destinationGuides[item.slug]?.tags.includes(experience))
  const chapters=regions.flatMap(region=>{
    const items=matching.filter(item=>item.region===region)
    return items.length?[{region,items}]:[]
  })
  return <section className={styles.explore} id="discover">
    <div className={styles.exploreHeader}><div><p className={styles.kicker}>The destination guide</p><h2>Five regions, countless stories.</h2><p>Choose a landscape, then explore the places and routes in each region.</p></div><span>{matching.length} {matching.length===1?'destination':'destinations'} on this page</span></div>
    <nav aria-label="Filter by travel experience" className={styles.filters}>
      <button className={styles.filterButton} type="button" aria-pressed={experience===''} onClick={()=>setExperience('')}>All experiences</button>
      {experiences.map(theme=><button key={theme} type="button" className={styles.filterButton} aria-pressed={experience===theme} onClick={()=>setExperience(theme)}>{theme}</button>)}
    </nav>
    <nav className={styles.regionNav} aria-label="Jump to a region">
      {chapters.map(({region,items},i)=><a key={region} href={'#region-'+regions.indexOf(region)}><small>Region {String(i+1).padStart(2,'0')}</small>{region}<span>{items.length} {items.length===1?'place':'places'} ↓</span></a>)}
    </nav>
    {!matching.length&&<CompactState kind="empty" level={3} title="No destinations match" description="Try another travel experience on this page."><button type="button" onClick={()=>setExperience('')}>See all experiences</button></CompactState>}
    {chapters.map(({region,items})=><section className={styles.chapter} key={region} id={'region-'+regions.indexOf(region)} style={{scrollMarginTop:'92px'}}>
      <div className={styles.chapterIntro}><p className={styles.kicker}>{regionStories[region].subtitle}</p><h2>{region}</h2><p>{regionStories[region].description}</p></div>
      <div className={styles.chapterPlaces}>{items.map(item=>{
        const guide=destinationGuides[item.slug], photoRegion=knownRegion(item.region)
        return <article className={styles.guideCard} key={item.slug}>
          {guide&&photoRegion&&<a className={styles.visual} href={'/destinations/'+item.slug} aria-label={'Read the guide to '+item.place}><TravelPhoto region={photoRegion} destination={item.slug} imageKey={guide.image}/><span className={styles.imageCredit}>{guide.caption}</span></a>}
          <div className={styles.guideCardBody}><p className={styles.kicker}>{guide?.headline||item.region}</p><h3><a href={'/destinations/'+item.slug}>{item.place}</a></h3><p>{guide?.intro||'Explore this destination and the published routes in our catalogue.'}</p>
          <div className={styles.tags}>{guide?.tags.map(tag=><span key={tag}>{tag}</span>)}</div><p className={styles.catalogueStat}><strong>{item.packages}</strong> published {item.packages===1?"route":"routes"} · From <strong>{money(item.minimum)}</strong> / person <small>Illustrative demo rates</small></p>
          <a className={styles.guideLink} href={'/destinations/'+item.slug}>Explore the destination →</a></div>
        </article>
      })}</div>
    </section>)}
    <nav className={styles.pagination} aria-label="Destination pages">{page>1&&<a href={'?page='+(page-1)}>← Previous destinations</a>}{data.more&&page<10000&&<a href={'?page='+(page+1)}>Next destinations →</a>}</nav>
  </section>
}