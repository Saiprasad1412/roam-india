'use client'
import {deadlineRead} from '@/lib/deadlineRead'

import { useEffect, useState } from 'react'
import {useLocale} from '@/lib/locale'
import {destinationLocale} from './destinationLocale'
import type { Destination } from '../../../../contracts/catalog'
import { DestinationCard, TravelPhoto } from '../components/TravelPhoto'
import {CompactState} from '../components/CompactState'
import { money } from './tours'
import { destinationGuides, experiences, knownRegion, regions, regionStories, type Experience } from './destinationGuide'
import styles from '../app/destinations/destination-guide.module.css'

export function DestinationGrid({preview=false,page=1}:{preview?:boolean,page?:number}) {
  const {locale,t}=useLocale()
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
    {visible.length ? <div className="ri-home-destinations" lang="en">
      {visible.map(item=><DestinationCard key={item.slug} item={item}/>)}
    </div> : <CompactState kind="empty" level={3} title="No destinations found" description="See the destination catalogue for other published guides."><a href="/destinations">Browse all destinations</a></CompactState>}
    <div className="mt-6 flex gap-6 text-brand underline">
      {page>1 && <a href={'?page='+(page-1)}>{t("Previous destinations","\u0c2e\u0c41\u0c28\u0c41\u0c2a\u0c1f\u0c3f \u0c17\u0c2e\u0c4d\u0c2f\u0c38\u0c4d\u0c25\u0c3e\u0c28\u0c3e\u0c32\u0c41")}</a>}
      {(data.more||data.items.length>visible.length)&&page<10000&&<a href="/destinations">{t("All destinations","\u0c05\u0c28\u0c4d\u0c28\u0c3f \u0c17\u0c2e\u0c4d\u0c2f\u0c38\u0c4d\u0c25\u0c3e\u0c28\u0c3e\u0c32\u0c41")}</a>}
    </div>
  </>
  const matching=visible.filter(item=>!experience||destinationGuides[item.slug]?.tags.includes(experience))
  const chapters=regions.flatMap(region=>{
    const items=matching.filter(item=>item.region===region)
    return items.length?[{region,items}]:[]
  })
  return <section className={styles.explore} id="discover" lang={locale}>
    {locale==="te"&&<p lang="te" className="text-sm text-muted">{t("Guide translations are available; catalogue details and place names remain in English.","\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41 \u0c2e\u0c3e\u0c30\u0c4d\u0c17\u0c26\u0c30\u0c4d\u0c36\u0c15 \u0c38\u0c2e\u0c3e\u0c1a\u0c3e\u0c30\u0c02 \u0c05\u0c02\u0c26\u0c41\u0c2c\u0c3e\u0c1f\u0c41\u0c32\u0c4b \u0c09\u0c02\u0c26\u0c3f. \u0c15\u0c47\u0c1f\u0c32\u0c3e\u0c17\u0c4d \u0c35\u0c3f\u0c35\u0c30\u0c3e\u0c32\u0c41, \u0c2a\u0c4d\u0c30\u0c26\u0c47\u0c36\u0c3e\u0c32 \u0c2a\u0c47\u0c30\u0c4d\u0c32\u0c41 \u0c07\u0c02\u0c17\u0c4d\u0c32\u0c40\u0c37\u0c4d\u200c\u0c32\u0c4b \u0c09\u0c02\u0c1f\u0c3e\u0c2f\u0c3f.")}</p>}<div className={styles.exploreHeader}><div><p className={styles.kicker}>{t("The destination guide","\u0c17\u0c2e\u0c4d\u0c2f\u0c38\u0c4d\u0c25\u0c3e\u0c28\u0c3e\u0c32 \u0c2e\u0c3e\u0c30\u0c4d\u0c17\u0c26\u0c30\u0c4d\u0c36\u0c3f\u0c28\u0c3f")}</p><h2>{t("Five regions, countless stories.","\u0c10\u0c26\u0c41 \u0c2a\u0c4d\u0c30\u0c3e\u0c02\u0c24\u0c3e\u0c32\u0c41, \u0c0e\u0c28\u0c4d\u0c28\u0c4b \u0c15\u0c25\u0c32\u0c41.")}</h2><p>{t("Choose a landscape, then explore the places and routes in each region.","\u0c2a\u0c4d\u0c30\u0c15\u0c43\u0c24\u0c3f \u0c32\u0c47\u0c26\u0c3e \u0c35\u0c3e\u0c30\u0c38\u0c24\u0c4d\u0c35 \u0c30\u0c15\u0c3e\u0c28\u0c4d\u0c28\u0c3f \u0c0e\u0c02\u0c1a\u0c41\u0c15\u0c41\u0c28\u0c3f \u0c2a\u0c4d\u0c30\u0c3e\u0c02\u0c24\u0c3e\u0c32\u0c28\u0c41 \u0c05\u0c28\u0c4d\u0c35\u0c47\u0c37\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f.")}</p></div><span>{matching.length} {matching.length===1?'destination':'destinations'} on this page</span></div>
    <nav aria-label="Filter by travel experience" className={styles.filters}>
      <button className={styles.filterButton} type="button" aria-pressed={experience===''} onClick={()=>setExperience('')}>{t("All experiences","\u0c05\u0c28\u0c4d\u0c28\u0c3f \u0c05\u0c28\u0c41\u0c2d\u0c35\u0c3e\u0c32\u0c41")}</button>
      {experiences.map(theme=><button key={theme} type="button" className={styles.filterButton} aria-pressed={experience===theme} onClick={()=>setExperience(theme)}>{theme==="Coast & water"?t(theme,"\u0c24\u0c40\u0c30\u0c02, \u0c1c\u0c32\u0c2e\u0c3e\u0c30\u0c4d\u0c17\u0c3e\u0c32\u0c41"):theme==="Hills & nature"?t(theme,"\u0c15\u0c4a\u0c02\u0c21\u0c32\u0c41, \u0c2a\u0c4d\u0c30\u0c15\u0c43\u0c24\u0c3f"):t(theme,"\u0c38\u0c02\u0c38\u0c4d\u0c15\u0c43\u0c24\u0c3f, \u0c35\u0c3e\u0c30\u0c38\u0c24\u0c4d\u0c35\u0c02")}</button>)}
    </nav>
    <nav className={styles.regionNav} lang="en" aria-label="Jump to a region">
      {chapters.map(({region,items},i)=><a key={region} href={'#region-'+regions.indexOf(region)}><small>Region {String(i+1).padStart(2,'0')}</small>{region}<span>{items.length} {items.length===1?'place':'places'} ↓</span></a>)}
    </nav>
    {!matching.length&&<CompactState kind="empty" level={3} title="No destinations match" description="Try another travel experience on this page."><button type="button" onClick={()=>setExperience('')}>{t("See all experiences","\u0c05\u0c28\u0c4d\u0c28\u0c3f \u0c05\u0c28\u0c41\u0c2d\u0c35\u0c3e\u0c32\u0c41 \u0c1a\u0c42\u0c21\u0c02\u0c21\u0c3f")}</button></CompactState>}
    {chapters.map(({region,items})=><section className={styles.chapter} key={region} id={'region-'+regions.indexOf(region)} style={{scrollMarginTop:'92px'}}>
      <div className={styles.chapterIntro} lang="en"><p className={styles.kicker}>{regionStories[region].subtitle}</p><h2>{region}</h2><p>{regionStories[region].description}</p></div>
      <div className={styles.chapterPlaces}>{items.map(item=>{
        const guide=destinationGuides[item.slug], photoRegion=knownRegion(item.region), translated=destinationLocale[item.slug]
        return <article className={styles.guideCard} key={item.slug}>
          {guide&&photoRegion&&<a className={styles.visual} href={'/destinations/'+item.slug} aria-label={'Read the guide to '+item.place}><TravelPhoto region={photoRegion} destination={item.slug} imageKey={guide.image}/><span className={styles.imageCredit}>{guide.caption}</span></a>}
          <div className={styles.guideCardBody} lang={locale}><p className={styles.kicker}>{guide&&translated?t(guide.headline,translated[0]):guide?.headline||item.region}</p><h3 lang="en"><a href={'/destinations/'+item.slug}>{item.place}</a></h3><p>{guide&&translated?t(guide.intro,translated[1]):guide?.intro||'Explore this destination and the published routes in our catalogue.'}</p>
          <div className={styles.tags} lang="en">{guide?.tags.map(tag=><span key={tag}>{tag}</span>)}</div><p className={styles.catalogueStat} lang="en"><strong>{item.packages}</strong> published {item.packages===1?"route":"routes"} · From <strong>{money(item.minimum)}</strong> / person <small>Illustrative demo rates</small></p>
          <a className={styles.guideLink} href={'/destinations/'+item.slug}>Explore the destination →</a></div>
        </article>
      })}</div>
    </section>)}
    <nav className={styles.pagination} aria-label="Destination pages">{page>1&&<a href={'?page='+(page-1)}>← Previous destinations</a>}{data.more&&page<10000&&<a href={'?page='+(page+1)}>Next destinations →</a>}</nav>
  </section>
}