'use client'
import {useState} from 'react'
import {useLocale} from '@/lib/locale'
import type {Tour} from '../../../../contracts/catalog'
import {placesVisited,type VisitPlace} from './placesVisited'
import {travelImageSources} from '@/lib/travelImageSources'
import './places-visited.css'
function Place({place,index}:{place:VisitPlace;index:number}){
 const {t}=useLocale(),[failed,setFailed]=useState(false)
 return <article className="ri-place-visit"><div className="ri-place-visit-thumb">{place.image_key&&!failed?<img {...travelImageSources(place.image_key)} alt={place.image_label||place.title} sizes="(max-width:700px) 96px, 124px" loading="lazy" decoding="async" onError={()=>setFailed(true)}/>:<span className="ri-place-visit-marker" aria-hidden="true">{String(index).padStart(2,'0')}</span>}</div><div className="ri-place-visit-copy"><p className="ri-place-visit-number">{String(index).padStart(2,'0')}</p><h3 lang="en">{place.title}</h3><p lang="en">{place.description}</p>{place.access_note&&<p className="ri-place-visit-access" lang="en">{place.access_note}</p>}</div></article>
}
export function PlacesYouVisit({tour}:{tour:Tour}){
 const {locale,t}=useLocale(),{groups,count}=placesVisited(tour)
 const [selected,setSelected]=useState<string|null>(null)
 const destinations=[...new Set(groups.flatMap(group=>group.destination?[group.destination]:[]))]
 const groupsVisible=groups.map((group,index)=>({group,index})).filter(({group})=>selected===null||group.destination===selected)
 const number=(groupIndex:number,index:number)=>groups.slice(0,groupIndex).reduce((n,g)=>n+g.places.length,0)+index+1
 return <section lang={locale} id="itinerary" className="ri-panel ri-places-visited scroll-mt-24" aria-labelledby="places-visit-heading">
 <header><div><p className="ri-eyebrow">{t('Discover the route','ప్రయాణ మార్గాన్ని తెలుసుకోండి')}</p><h2 id="places-visit-heading">{t("Places you'll visit","మీరు సందర్శించే ప్రదేశాలు")}</h2><p>{t('Explore the published stops in visit order. The core route is the same across travel styles.','ప్రచురించిన సందర్శన ప్రదేశాలను వాటి క్రమంలో చూడండి. అన్ని ప్రయాణ స్థాయిలకు ప్రధాన మార్గం ఒకటే.')}</p></div>{count>0&&<span className="ri-place-count"><strong>{count}</strong> {t(count===1?'place':'places',count===1?'ప్రదేశం':'ప్రదేశాలు')}</span>}</header>
 {!count?<p className="ri-places-note">{t('Named visit details are not published for this itinerary.','ఈ ప్రయాణానికి సందర్శన ప్రదేశాల వివరాలు ప్రచురించబడలేదు.')}</p>:<>
 {destinations.length>=2&&<div className="ri-place-day-filter" role="group" aria-label={t('Filter by destination','గమ్యస్థానం ప్రకారం ఎంపిక')}><button type="button" aria-pressed={selected===null} onClick={()=>setSelected(null)}>{t('All places','అన్ని ప్రదేశాలు')}</button>{destinations.map(destination=><button key={destination} type="button" lang="en" aria-pressed={selected===destination} onClick={()=>setSelected(destination)}>{destination}</button>)}</div>}
 {groupsVisible.map(({group,index})=><section key={index} className="ri-place-day-group" aria-label={group.destination||t('Route highlights','మార్గంలోని ముఖ్య ప్రదేశాలు')}><h3 lang={group.destination?'en':locale}>{group.destination||t('Route highlights','మార్గంలోని ముఖ్య ప్రదేశాలు')}</h3><div className="ri-place-visit-grid">{group.places.map((place,i)=><Place key={place.title} place={place} index={number(index,i)}/>)}</div></section>)}
 <p className="ri-places-note">{t('Visit order is illustrative; access may vary with weather, opening hours and local conditions. Photos show the named places where available.','సందర్శన క్రమం ఉదాహరణకు మాత్రమే; వాతావరణం, తెరిచే సమయాలు, స్థానిక పరిస్థితుల ఆధారంగా ప్రవేశం మారవచ్చు. అందుబాటులో ఉన్న చిత్రాలు పేర్కొన్న ప్రదేశాలను చూపుతాయి.')}</p>
 </>}
 </section>
}
