'use client'
import {useEffect,useMemo,useRef,useState} from 'react'
import type {Tour} from '../../../../contracts/catalog'
import {useLocale} from '@/lib/locale'
import {clampMap,MIN_MAP_SCALE,fitMap,groupedMapMarkers,landAttribution,MAP_HEIGHT,MAP_WIDTH,mapLandPaths,mapWaterPaths,approximateMapScale,projectMap,routeMapItems,indexedRouteSegments,panMapFrame,zoomMapFrame,type MapFrame,type MapItem} from './routeMapModel'
import styles from './PackageRouteMap.module.css'

export function PackageRouteMap({tour}:{tour:Tour}){
 const {locale,t}=useLocale()
 const {stops,sights}=useMemo(()=>routeMapItems(tour),[tour])
 const [showSights,setShowSights]=useState(false)
 const items=showSights?[...sights,...stops]:stops
 const fit=fitMap(items)
 const [view,setView]=useState<MapFrame>()
 const frame=view??fit
 const svgRef=useRef<SVGSVGElement>(null)
 const frameRef=useRef(frame);frameRef.current=frame
 const animation=useRef<number|undefined>(undefined)
 const drag=useRef<{id:number;x:number;y:number;frame:MapFrame}|null>(null)
 const [dragging,setDragging]=useState(false)
 const [touchPan,setTouchPan]=useState(false)
 const [selectedId,setSelectedId]=useState(stops[0]?.id??'')
 const selected=items.find(item=>item.id===selectedId)??stops[0]
 const [hover,setHover]=useState<MapItem>()
 const active=hover??selected
 const regions=mapLandPaths(frame)
 const water=mapWaterPaths(frame)
 const scaleBar=approximateMapScale(frame)
 const riverLabels=new Map<string,readonly [number,number]>();for(const river of water.rivers){const [x,y]=river.label;if(river.name&&x>45&&x<MAP_WIDTH-70&&y>35&&y<MAP_HEIGHT-45&&!riverLabels.has(river.name))riverLabels.set(river.name,river.label)}
 const hasPoints=items.some(item=>item.point)
 const groups=groupedMapMarkers(items)
 const index=selected?.index
 const segmentSelected=(fromIndex:number,toIndex:number)=>fromIndex===index||(index===stops.length-1&&toIndex===index)
 const labelGroups=groups.slice().sort((a,b)=>Number(b.some(m=>m.id===active?.id))-Number(a.some(m=>m.id===active?.id)))
 const labelIds=new Set<string>();const boxes:{left:number;right:number;top:number;bottom:number}[]=[]
 for(const group of labelGroups){const m=group.find(x=>x.id===active?.id)??group.find(x=>x.kind==='stop');if(!m?.point)continue;const [x,y]=projectMap(m.point.lon,m.point.lat,frame);if(x<15||x>MAP_WIDTH-15||y<25||y>MAP_HEIGHT-15)continue;const width=m.name.length*10+12;const right=x>MAP_WIDTH*.68;const box={left:right?x-23-width:x+18,right:right?x-18:x+23+width,top:y-39,bottom:y-11};if(box.left<0||box.right>MAP_WIDTH||boxes.some(b=>b.left<box.right&&b.right>box.left&&b.top<box.bottom&&b.bottom>box.top))continue;boxes.push(box);labelIds.add(group[0].id)}
 function choose(item:MapItem,recenter=true){
  halt();setSelectedId(item.id);setHover(undefined)
  if(recenter&&item.point){
   const [x,y]=projectMap(item.point.lon,item.point.lat,frame)
   if(x<30||x>MAP_WIDTH-30||y<30||y>MAP_HEIGHT-30)setView(clampMap({...frame,lon:item.point.lon,lat:item.point.lat}))
  }
 }
 function halt(){if(animation.current!==undefined){cancelAnimationFrame(animation.current);animation.current=undefined}}
 function animate(next:MapFrame){
  halt();const from=frameRef.current
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){setView(next);return}
  const start=performance.now()
  const tick=(now:number)=>{const p=Math.min(1,(now-start)/180),e=1-(1-p)**3
   setView(clampMap({lon:from.lon+(next.lon-from.lon)*e,lat:from.lat+(next.lat-from.lat)*e,scale:from.scale+(next.scale-from.scale)*e}))
   if(p<1)animation.current=requestAnimationFrame(tick);else animation.current=undefined
  };animation.current=requestAnimationFrame(tick)
 }
 function pan(x:number,y:number){halt();setView(panMapFrame(frameRef.current,-x,y))}
 function zoom(factor:number){animate(zoomMapFrame(frameRef.current,factor))}
 useEffect(()=>{
  const svg=svgRef.current;if(!svg)return
  const wheel=(e:WheelEvent)=>{
   if(!e.shiftKey||document.activeElement!==svg)return
   e.preventDefault();halt()
   const rect=svg.getBoundingClientRect()
   if(!rect.width||!rect.height)return
   const x=(e.clientX-rect.left)*MAP_WIDTH/rect.width,y=(e.clientY-rect.top)*MAP_HEIGHT/rect.height
   setView(zoomMapFrame(frameRef.current,Math.exp(-Math.max(-120,Math.min(120,e.deltaY||e.deltaX))*.004),x,y))
  }
  svg.addEventListener('wheel',wheel,{passive:false})
  return()=>{svg.removeEventListener('wheel',wheel);halt()}
 },[hasPoints])

 const stopLabel=(item:MapItem)=>item.kind==='stop'?t('Stop','స్టాప్')+' '+((item.index??0)+1):t('Sight','సందర్శన స్థలం')
 const itemLabel=(item:MapItem)=>stopLabel(item)+': '+item.name
 const toggle=(next:boolean)=>{halt();setShowSights(next);setView(undefined);setHover(undefined);if(!next&&selected?.kind==='sight')setSelectedId(stops[0]?.id??'')}
 return <section className={styles.root} lang={locale} aria-label={t('Regional route map','ప్రాంతీయ ప్రయాణ మ్యాప్')}>
  <div className={styles.top}><p className={styles.intro}>{t('Explore the published route and selected sightseeing areas.','ప్రచురించిన ప్రయాణ మార్గం, కొన్ని సందర్శన ప్రదేశాలు చూడండి.')}</p>{sights.length>0&&<label className={styles.toggle}><input type="checkbox" checked={showSights} onChange={e=>toggle(e.target.checked)}/>{t('Show sights','సందర్శన స్థలాలు చూపండి')}</label>}</div>
  <div className={styles.layout}><div className={styles.mapColumn}>
  {hasPoints?<><div className={styles.canvas}>
   <svg ref={svgRef} className={styles.map} data-dragging={dragging} data-touchpan={touchPan} viewBox={'0 0 '+MAP_WIDTH+' '+MAP_HEIGHT} role="group" aria-label={t('Geographic route map. Use arrow keys to pan or select a stop.','భౌగోళిక ప్రయాణ మ్యాప్. దిశ బటన్లతో కదిలించండి లేదా స్టాప్ ఎంచుకోండి.')} tabIndex={0} onPointerDown={e=>{
    if(e.button!==0||(e.pointerType==='touch'&&!touchPan)||(e.target as Element).closest('[role="button"]'))return
    halt();drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,frame:frameRef.current};e.currentTarget.setPointerCapture(e.pointerId);setDragging(true);setHover(undefined)
    if(e.pointerType!=='touch')e.currentTarget.focus({preventScroll:true})
   }} onPointerMove={e=>{
    const start=drag.current;if(!start||start.id!==e.pointerId)return
    const rect=e.currentTarget.getBoundingClientRect();if(!rect.width||!rect.height)return
    setView(panMapFrame(start.frame,(e.clientX-start.x)*MAP_WIDTH/rect.width,(e.clientY-start.y)*MAP_HEIGHT/rect.height))
   }} onPointerUp={e=>{if(drag.current?.id===e.pointerId){drag.current=null;setDragging(false);if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId)}}} onPointerCancel={()=>{drag.current=null;setDragging(false)}} onLostPointerCapture={()=>{drag.current=null;setDragging(false)}} onKeyDown={e=>{
    if(e.target!==e.currentTarget)return
    const moves:Record<string,[number,number]>={ArrowLeft:[-70,0],ArrowRight:[70,0],ArrowUp:[0,70],ArrowDown:[0,-70]}
    if(moves[e.key]){e.preventDefault();pan(...moves[e.key])}
    else if(e.key==='+'||e.key==='='){e.preventDefault();zoom(1.3)}
    else if(e.key==='-'){e.preventDefault();zoom(1/1.3)}
    else if(e.key==='Escape'){setTouchPan(false);drag.current=null;setDragging(false)}
   }}>
    <title>{t('South India route overview','దక్షిణ భారత ప్రయాణ మార్గం')}</title>
    <rect width={MAP_WIDTH} height={MAP_HEIGHT} className={styles.water}/>
    {regions.map((d,i)=><path key={i} d={d} className={styles.land} fillRule="evenodd" aria-hidden="true"/>)}
    <g aria-hidden="true">{water.rivers.map((river,i)=><path key={'river-'+i} d={river.path} className={styles.river}/>)}{water.lakes.map((lake,i)=><path key={'lake-'+i} d={lake.path} className={styles.lake} fillRule="evenodd"/>)}</g>
    <g aria-hidden="true" className={styles.grid}>{Array.from({length:13},(_,i)=>73+i).map(lon=>{const [x]=projectMap(lon,frame.lat,frame);return <line key={'lon'+lon} x1={x} x2={x} y1={0} y2={MAP_HEIGHT}/>})}{Array.from({length:13},(_,i)=>8+i).map(lat=>{const [,y]=projectMap(frame.lon,lat,frame);return <line key={'lat'+lat} x1={0} x2={MAP_WIDTH} y1={y} y2={y}/>})}</g>
    {Array.from(riverLabels.entries()).map(([name,[x,y]])=><text key={name} x={x} y={y-5} className={styles.riverLabel} aria-hidden="true">{name}</text>)}
    {indexedRouteSegments(stops).sort((a,b)=>Number(segmentSelected(a.fromIndex,a.toIndex))-Number(segmentSelected(b.fromIndex,b.toIndex))).map(seg=>{const [x1,y1]=projectMap(seg.from.lon,seg.from.lat,frame),[x2,y2]=projectMap(seg.to.lon,seg.to.lat,frame);return <line key={seg.fromIndex} className={styles.path} data-selected={segmentSelected(seg.fromIndex,seg.toIndex)} x1={x1} y1={y1} x2={x2} y2={y2} aria-hidden="true"/>})}
    {groups.map(group=>{
      const marker=group.find(m=>m.id===selected?.id)??group.find(m=>m.kind==='stop')??group[0]
      const [x,y]=projectMap(marker.point!.lon,marker.point!.lat,frame)
      if(x<15||x>MAP_WIDTH-15||y<15||y>MAP_HEIGHT-15)return null
      const isActive=group.some(m=>m.id===active?.id)
      const numbers=group.filter(m=>m.kind==='stop').map(m=>(m.index??0)+1).join('/')
      const label=numbers||'•'
      const activate=()=>{const current=group.findIndex(m=>m.id===selectedId);choose(group[(current+1)%group.length])}
      return <g key={group.map(m=>m.id).join('-')} role="button" tabIndex={0} aria-label={group.map(itemLabel).join('; ')} aria-pressed={isActive} className={styles.marker} data-active={isActive} data-kind={numbers?'stop':'sight'} transform={'translate('+x+' '+y+')'} onMouseEnter={()=>setHover(marker)} onMouseLeave={()=>setHover(undefined)} onFocus={()=>setHover(marker)} onBlur={()=>setHover(undefined)} onClick={activate} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate()}}}>
       <title>{group.map(itemLabel).join(' • ')}</title><circle r={label.length>2?18:15}/><text textAnchor="middle" dy=".34em" aria-hidden="true">{label}</text>{labelIds.has(group[0].id)&&<text className={styles.markerLabel} x={x>MAP_WIDTH*.68?-23:23} y={-21} textAnchor={x>MAP_WIDTH*.68?'end':'start'} aria-hidden="true">{marker.name}</text>}
      </g>
    })}
    <g aria-hidden="true" className={styles.scaleBar} transform={'translate(20 '+(MAP_HEIGHT-20)+')'}><path d={'M0 -4V0H'+scaleBar.pixels+'V-4'}/><text x={scaleBar.pixels/2} y="-7" textAnchor="middle">~{scaleBar.km} km</text></g>
    <g aria-hidden="true" className={styles.compass} transform="translate(24 25)"><text x="0" y="0" textAnchor="middle">N</text><path d="M0 5 L-5 18 L0 15 L5 18 Z"/></g>
   </svg>
   <div className={styles.controls} aria-label={t('Map controls','మ్యాప్ నియంత్రణలు')}>
    <button type="button" aria-label={t('Zoom in','పెద్దగా చూడండి')} onClick={()=>zoom(1.3)} disabled={frame.scale>=1600}>+</button>
    <button type="button" aria-label={t('Zoom out','చిన్నగా చూడండి')} onClick={()=>zoom(1/1.3)} disabled={frame.scale<=MIN_MAP_SCALE}>−</button>
    <button type="button" onClick={()=>{halt();setView(undefined);setHover(undefined)}}>{t('Fit','మొత్తం')}</button>
   </div>
   <div className={styles.pan} aria-label={t('Pan map','మ్యాప్ కదిలించండి')}><button type="button" aria-label={t('Pan west','పడమర')} onClick={()=>pan(-70,0)}>←</button><button type="button" aria-label={t('Pan north','ఉత్తరం')} onClick={()=>pan(0,70)}>↑</button><button type="button" aria-label={t('Pan south','దక్షిణం')} onClick={()=>pan(0,-70)}>↓</button><button type="button" aria-label={t('Pan east','తూర్పు')} onClick={()=>pan(70,0)}>→</button></div>
  </div><div className={styles.interaction}><span>{t('Drag to pan. Focus the map, then hold Shift and scroll to zoom.','మ్యాప్ లాగి కదిలించండి. మ్యాప్‌పై ఫోకస్ చేసి Shift నొక్కి స్క్రోల్ చేయండి.')}</span><button type="button" aria-pressed={touchPan} onClick={()=>setTouchPan(v=>!v)}>{touchPan?t('Exit touch pan','టచ్ పాన్ ఆపండి'):t('Enable touch pan','టచ్ పాన్ ప్రారంభించండి')}</button></div><p className={styles.legend}><span aria-hidden="true"/> {t('Dashed line shows stop order, not actual roads or driving directions.','చుక్కల గీత స్టాప్‌ల క్రమం మాత్రమే; నిజమైన రోడ్లు లేదా డ్రైవింగ్ దిశలు కావు.')}</p></>:<p className={styles.note}>{t('Published stop coordinates are not verified yet. The ordered route is available below.','ప్రచురించిన స్టాప్‌ల స్థానం ఇంకా నిర్ధారించలేదు. క్రమం కింద ఉంది.')}</p>}
  </div><div className={styles.infoColumn}><div className={styles.detail} aria-live="polite">
   {active&&<><div><small>{stopLabel(active)}</small><strong lang="en">{active.name}</strong></div><p>{active.days.length?t('Mentioned in itinerary day(s): ','ప్రయాణ వివరాల్లో రోజు(లు): ')+active.days.join(', '):t('Exact day not specified.','ఖచ్చితమైన రోజు పేర్కొనలేదు.')}</p>{active.days.length>0&&<ul className={styles.days}>{(tour.itinerary??[]).filter(d=>active.days.includes(d.day)).map(d=><li key={d.day}><small>{t('Day','రోజు')} {d.day}</small><span lang="en">{d.title}</span></li>)}</ul>}{selected?.kind==='stop'&&selected.id===active.id&&stops.length>1&&index!==undefined&&<p className={styles.leg}><small>{index===stops.length-1?t('Previous leg','మునుపటి మార్గం'):t('Next leg','తదుపరి మార్గం')}</small><span lang="en">{index===stops.length-1?stops[index-1].name+' → '+stops[index].name:stops[index].name+' → '+stops[index+1].name}</span></p>}<p>{active.point?t('Approximate geographic location; not a confirmed pickup point.','సుమారు భౌగోళిక స్థానం; నిర్ధారించిన పికప్ ప్రదేశం కాదు.'):t('Location coordinates not verified.','స్థానం నిర్ధారించలేదు.')}</p>{active.point&&<a href={active.point.source} target="_blank" rel="noopener noreferrer">{t('Location source','స్థాన సమాచారం')}</a>}</>}
  </div>
  <div className={styles.sequence}><p className={styles.listTitle}>{t('Ordered itinerary stops','ప్రయాణ స్టాప్‌ల క్రమం')}</p><ol>{stops.map(item=><li key={item.id}><button type="button" aria-pressed={selected?.id===item.id} onClick={()=>choose(item)}><span className={styles.num}>{(item.index??0)+1}</span><span lang="en">{item.name}</span>{!item.point&&<small>{t('No pin','పిన్ లేదు')}</small>}</button></li>)}</ol>
   {index!==undefined&&<div className={styles.stepControls}><button className={styles.next} type="button" disabled={index===0} onClick={()=>choose(stops[index-1])}>{t('Previous stop','మునుపటి స్టాప్')}</button><span>{index+1} / {stops.length}</span><button className={styles.next} type="button" disabled={index===stops.length-1} onClick={()=>choose(stops[index+1])}>{t('Next stop','తర్వాతి స్టాప్')} <span aria-hidden="true">→</span></button></div>}
  </div>
  {showSights&&sights.length>0&&<div className={styles.sequence}><p className={styles.listTitle}>{t('Named itinerary sights with verified area coordinates','స్థానం నిర్ధారించిన సందర్శన స్థలాలు')}</p><ul>{sights.map(item=><li key={item.id}><button type="button" aria-pressed={selected?.id===item.id} onClick={()=>choose(item)}><span aria-hidden="true">•</span><span lang="en">{item.name}</span></button></li>)}</ul><p className={styles.note}>{t('Other itinerary activities may not have a verified location. Access remains subject to itinerary conditions.','ఇతర కార్యకలాపాల స్థానాలు నిర్ధారించకపోవచ్చు. సందర్శన ప్రయాణ నిబంధనలకు లోబడి ఉంటుంది.')}</p></div>}
  </div></div><p className={styles.credit}>{t('Regional physical map: ','ప్రాంతీయ భౌగోళిక సమాచారం: ')}<a href={landAttribution.license} target="_blank" rel="noopener noreferrer">Natural Earth (public domain)</a>. {t('Not a street-level navigation map.','ఇది వీధి స్థాయి నావిగేషన్ మ్యాప్ కాదు.')}</p>
 </section>
}
