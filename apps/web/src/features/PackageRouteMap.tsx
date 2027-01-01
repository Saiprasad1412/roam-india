'use client'
import {useMemo,useState} from 'react'
import type {Tour} from '../../../../contracts/catalog'
import {useLocale} from '@/lib/locale'
import {clampMap,MIN_MAP_SCALE,fitMap,groupedMapMarkers,landAttribution,MAP_HEIGHT,MAP_WIDTH,mapLandPaths,projectMap,routeMapItems,routeSegments,type MapFrame,type MapItem} from './routeMapModel'
import styles from './PackageRouteMap.module.css'

export function PackageRouteMap({tour}:{tour:Tour}){
 const {locale,t}=useLocale()
 const {stops,sights}=useMemo(()=>routeMapItems(tour),[tour])
 const [showSights,setShowSights]=useState(false)
 const items=showSights?[...sights,...stops]:stops
 const fit=fitMap(items)
 const [view,setView]=useState<MapFrame>()
 const frame=view??fit
 const [selectedId,setSelectedId]=useState(stops[0]?.id??'')
 const selected=items.find(item=>item.id===selectedId)??stops[0]
 const [hover,setHover]=useState<MapItem>()
 const active=hover??selected
 const regions=mapLandPaths(frame)
 const hasPoints=items.some(item=>item.point)
 const groups=groupedMapMarkers(items)
 const index=selected?.index
 function choose(item:MapItem,recenter=true){
  setSelectedId(item.id);setHover(undefined)
  if(recenter&&item.point){
   const [x,y]=projectMap(item.point.lon,item.point.lat,frame)
   if(x<30||x>MAP_WIDTH-30||y<30||y>MAP_HEIGHT-30)setView(clampMap({...frame,lon:item.point.lon,lat:item.point.lat}))
  }
 }
 function pan(x:number,y:number){
  setView(clampMap({...frame,lon:frame.lon+x/Math.cos(13.5*Math.PI/180)/frame.scale,lat:frame.lat+y/frame.scale}))
 }
 function zoom(factor:number){setView(clampMap({...frame,scale:frame.scale*factor}))}
 const stopLabel=(item:MapItem)=>item.kind==='stop'?t('Stop','స్టాప్')+' '+((item.index??0)+1):t('Sight','సందర్శన స్థలం')
 const itemLabel=(item:MapItem)=>stopLabel(item)+': '+item.name
 const toggle=(next:boolean)=>{setShowSights(next);setView(undefined);setHover(undefined);if(!next&&selected?.kind==='sight')setSelectedId(stops[0]?.id??'')}
 return <section className={styles.root} lang={locale} aria-label={t('Regional route map','ప్రాంతీయ ప్రయాణ మ్యాప్')}>
  <div className={styles.top}><p className={styles.intro}>{t('Explore the published route and selected sightseeing areas.','ప్రచురించిన ప్రయాణ మార్గం, కొన్ని సందర్శన ప్రదేశాలు చూడండి.')}</p>{sights.length>0&&<label className={styles.toggle}><input type="checkbox" checked={showSights} onChange={e=>toggle(e.target.checked)}/>{t('Show sights','సందర్శన స్థలాలు చూపండి')}</label>}</div>
  {hasPoints?<><div className={styles.canvas}>
   <svg className={styles.map} viewBox={'0 0 '+MAP_WIDTH+' '+MAP_HEIGHT} role="group" aria-label={t('Geographic route map. Use arrow keys to pan or select a stop.','భౌగోళిక ప్రయాణ మ్యాప్. దిశ బటన్లతో కదిలించండి లేదా స్టాప్ ఎంచుకోండి.')} tabIndex={0} onKeyDown={e=>{
    if(e.target!==e.currentTarget)return
    const moves:Record<string,[number,number]>={ArrowLeft:[-70,0],ArrowRight:[70,0],ArrowUp:[0,70],ArrowDown:[0,-70]}
    if(moves[e.key]){e.preventDefault();pan(...moves[e.key])}
    else if(e.key==='+'||e.key==='='){e.preventDefault();zoom(1.3)}
    else if(e.key==='-'){e.preventDefault();zoom(1/1.3)}
   }}>
    <title>{t('South India route overview','దక్షిణ భారత ప్రయాణ మార్గం')}</title>
    <rect width={MAP_WIDTH} height={MAP_HEIGHT} className={styles.water}/>
    {regions.map((d,i)=><path key={i} d={d} className={styles.land} fillRule="evenodd" aria-hidden="true"/>)}
    <g aria-hidden="true" className={styles.grid}>{Array.from({length:13},(_,i)=>73+i).map(lon=>{const [x]=projectMap(lon,frame.lat,frame);return <line key={'lon'+lon} x1={x} x2={x} y1={0} y2={MAP_HEIGHT}/>})}{Array.from({length:13},(_,i)=>8+i).map(lat=>{const [,y]=projectMap(frame.lon,lat,frame);return <line key={'lat'+lat} x1={0} x2={MAP_WIDTH} y1={y} y2={y}/>})}</g>
    {routeSegments(stops).map(([a,b],i)=>{const [x1,y1]=projectMap(a.lon,a.lat,frame),[x2,y2]=projectMap(b.lon,b.lat,frame);return <line key={i} className={styles.path} x1={x1} y1={y1} x2={x2} y2={y2} aria-hidden="true"/>})}
    {groups.map(group=>{
      const marker=group.find(m=>m.id===selected?.id)??group.find(m=>m.kind==='stop')??group[0]
      const [x,y]=projectMap(marker.point!.lon,marker.point!.lat,frame)
      if(x<15||x>MAP_WIDTH-15||y<15||y>MAP_HEIGHT-15)return null
      const isActive=group.some(m=>m.id===active?.id)
      const numbers=group.filter(m=>m.kind==='stop').map(m=>(m.index??0)+1).join('/')
      const label=numbers||'•'
      const activate=()=>{const current=group.findIndex(m=>m.id===selectedId);choose(group[(current+1)%group.length])}
      return <g key={group.map(m=>m.id).join('-')} role="button" tabIndex={0} aria-label={group.map(itemLabel).join('; ')} aria-pressed={isActive} className={styles.marker} data-active={isActive} data-kind={numbers?'stop':'sight'} transform={'translate('+x+' '+y+')'} onMouseEnter={()=>setHover(marker)} onMouseLeave={()=>setHover(undefined)} onFocus={()=>setHover(marker)} onBlur={()=>setHover(undefined)} onClick={activate} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate()}}}>
       <title>{group.map(itemLabel).join(' • ')}</title><circle r={label.length>2?18:15}/><text textAnchor="middle" dy=".34em" aria-hidden="true">{label}</text>
      </g>
    })}
    <g aria-hidden="true" className={styles.compass} transform="translate(24 25)"><text x="0" y="0" textAnchor="middle">N</text><path d="M0 5 L-5 18 L0 15 L5 18 Z"/></g>
   </svg>
   <div className={styles.controls} aria-label={t('Map controls','మ్యాప్ నియంత్రణలు')}>
    <button type="button" aria-label={t('Zoom in','పెద్దగా చూడండి')} onClick={()=>zoom(1.3)} disabled={frame.scale>=1600}>+</button>
    <button type="button" aria-label={t('Zoom out','చిన్నగా చూడండి')} onClick={()=>zoom(1/1.3)} disabled={frame.scale<=MIN_MAP_SCALE}>−</button>
    <button type="button" onClick={()=>{setView(undefined);setHover(undefined)}}>{t('Fit','మొత్తం')}</button>
   </div>
   <div className={styles.pan} aria-label={t('Pan map','మ్యాప్ కదిలించండి')}><button type="button" aria-label={t('Pan west','పడమర')} onClick={()=>pan(-70,0)}>←</button><button type="button" aria-label={t('Pan north','ఉత్తరం')} onClick={()=>pan(0,70)}>↑</button><button type="button" aria-label={t('Pan south','దక్షిణం')} onClick={()=>pan(0,-70)}>↓</button><button type="button" aria-label={t('Pan east','తూర్పు')} onClick={()=>pan(70,0)}>→</button></div>
  </div><p className={styles.legend}><span aria-hidden="true"/> {t('Dashed line shows stop order, not actual roads or driving directions.','చుక్కల గీత స్టాప్‌ల క్రమం మాత్రమే; నిజమైన రోడ్లు లేదా డ్రైవింగ్ దిశలు కావు.')}</p></>:<p className={styles.note}>{t('Published stop coordinates are not verified yet. The ordered route is available below.','ప్రచురించిన స్టాప్‌ల స్థానం ఇంకా నిర్ధారించలేదు. క్రమం కింద ఉంది.')}</p>}
  <div className={styles.detail} aria-live="polite">
   {active&&<><div><small>{stopLabel(active)}</small><strong lang="en">{active.name}</strong></div><p>{active.days.length?t('Mentioned in itinerary day(s): ','ప్రయాణ వివరాల్లో రోజు(లు): ')+active.days.join(', '):t('Exact day not specified.','ఖచ్చితమైన రోజు పేర్కొనలేదు.')}</p><p>{active.point?t('Approximate geographic location; not a confirmed pickup point.','సుమారు భౌగోళిక స్థానం; నిర్ధారించిన పికప్ ప్రదేశం కాదు.'):t('Location coordinates not verified.','స్థానం నిర్ధారించలేదు.')}</p>{active.point&&<a href={active.point.source} target="_blank" rel="noopener noreferrer">{t('Location source','స్థాన సమాచారం')}</a>}</>}
  </div>
  <div className={styles.sequence}><p className={styles.listTitle}>{t('Ordered itinerary stops','ప్రయాణ స్టాప్‌ల క్రమం')}</p><ol>{stops.map(item=><li key={item.id}><button type="button" aria-pressed={selected?.id===item.id} onClick={()=>choose(item)}><span className={styles.num}>{(item.index??0)+1}</span><span lang="en">{item.name}</span>{!item.point&&<small>{t('No pin','పిన్ లేదు')}</small>}</button></li>)}</ol>
   {index!==undefined&&index<stops.length-1&&<button className={styles.next} type="button" onClick={()=>choose(stops[index+1])}>{t('Next stop','తర్వాతి స్టాప్')} <span aria-hidden="true">→</span></button>}
  </div>
  {showSights&&sights.length>0&&<div className={styles.sequence}><p className={styles.listTitle}>{t('Named itinerary sights with verified area coordinates','స్థానం నిర్ధారించిన సందర్శన స్థలాలు')}</p><ul>{sights.map(item=><li key={item.id}><button type="button" aria-pressed={selected?.id===item.id} onClick={()=>choose(item)}><span aria-hidden="true">•</span><span lang="en">{item.name}</span></button></li>)}</ul><p className={styles.note}>{t('Other itinerary activities may not have a verified location. Access remains subject to itinerary conditions.','ఇతర కార్యకలాపాల స్థానాలు నిర్ధారించకపోవచ్చు. సందర్శన ప్రయాణ నిబంధనలకు లోబడి ఉంటుంది.')}</p></div>}
  <p className={styles.credit}>{t('Regional land geometry: ','ప్రాంతీయ భౌగోళిక సమాచారం: ')}<a href={landAttribution.license} target="_blank" rel="noopener noreferrer">Natural Earth (public domain)</a>. {t('Not a street-level navigation map.','ఇది వీధి స్థాయి నావిగేషన్ మ్యాప్ కాదు.')}</p>
 </section>
}
