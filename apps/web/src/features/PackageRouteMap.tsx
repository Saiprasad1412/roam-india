'use client'
import {useEffect,useMemo,useRef,useState} from 'react'
import type {PointerEvent as ReactPointerEvent} from 'react'
import type {Tour} from '../../../../contracts/catalog'
import {useLocale} from '@/lib/locale'
import {clampMap,minMapScale,fitMap,groupedMapMarkers,landAttribution,DEFAULT_MAP_VIEWPORT,mapViewport,mapWheelState,type MapWheelEvent,mapLandPaths,mapWaterPaths,mapStatePaths,routeStates,stateLabelLocations,approximateMapScale,projectMap,routeMapItems,indexedRouteSegments,panMapFrame,pinchMapFrame,zoomMapFrame,type MapFrame,type MapItem} from './routeMapModel'
import styles from './PackageRouteMap.module.css'

type Pointer={x:number;y:number}
export function PackageRouteMap({tour}:{tour:Tour}){
 const {locale,t}=useLocale()
 const {stops,sights}=useMemo(()=>routeMapItems(tour),[tour])
 const [showSights,setShowSights]=useState(()=>!!tour.itinerary?.some(day=>Array.isArray(day.places)))
 const items=showSights?[...sights,...stops]:stops
 const [viewport,setViewport]=useState(DEFAULT_MAP_VIEWPORT)
 const {width:MAP_WIDTH,height:MAP_HEIGHT}=viewport
 const viewportRef=useRef(viewport);viewportRef.current=viewport
 const fit=fitMap(items,viewport)
 const [view,setView]=useState<MapFrame>()
 const frame=view?clampMap(view,viewport):fit
 const canvasRef=useRef<HTMLDivElement>(null),svgRef=useRef<SVGSVGElement>(null)
 const frameRef=useRef(frame);frameRef.current=frame
 const wheelRef=useRef(false),[wheelActive,setWheelActive]=useState(false)
 const gestureMoved=useRef(false),gestureStart=useRef<Pointer|undefined>(undefined),gestureMarker=useRef<string|undefined>(undefined),lastTouch=useRef(0)
 const animation=useRef<number|undefined>(undefined)
 const pointers=useRef(new Map<number,Pointer>())
 const [dragging,setDragging]=useState(false)
 const [selectedId,setSelectedId]=useState(stops[0]?.id??'')
 const selected=items.find(item=>item.id===selectedId)??stops[0]
 const [popupId,setPopupId]=useState<string>()
 const [hoverId,setHoverId]=useState<string>()
 const hoverTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined)
 const active=items.find(item=>item.id===(hoverId??popupId))??selected
 const popup=items.find(item=>item.id===(hoverId??popupId))
 const popupPoint=popup?.point?projectMap(popup.point.lon,popup.point.lat,frame,viewport):undefined
 const popupVisible=!!popup&&(!popupPoint||(popupPoint[0]>=12&&popupPoint[0]<=MAP_WIDTH-12&&popupPoint[1]>=12&&popupPoint[1]<=MAP_HEIGHT-12))
 const anchor=popupPoint??[MAP_WIDTH/2,MAP_HEIGHT/2]
 const regions=mapLandPaths(frame,viewport),water=mapWaterPaths(frame,viewport),activeStates=routeStates(stops),stateBorders=mapStatePaths(frame,activeStates,viewport)
 const scaleBar=approximateMapScale(frame)
 const [coverageLeft,coverageTop]=projectMap(72.5,19.5,frame,viewport),[coverageRight,coverageBottom]=projectMap(84.5,7.5,frame,viewport)
 const riverLabels=new Map<string,readonly [number,number]>();for(const river of water.rivers){const [x,y]=river.label;if(river.name&&x>40&&x<MAP_WIDTH-65&&y>25&&y<MAP_HEIGHT-30&&!riverLabels.has(river.name))riverLabels.set(river.name,river.label)}
 const hasPoints=items.some(item=>item.point)
 const groups=groupedMapMarkers(items)
 const sequence=selected?.kind==='sight'?sights:stops
 const cursor=sequence.findIndex(item=>item.id===selected?.id)
 const index=selected?.index
 const segmentSelected=(fromIndex:number,toIndex:number)=>fromIndex===index||(index===stops.length-1&&toIndex===index)
 function cancelHoverTimer(){if(hoverTimer.current!==undefined)clearTimeout(hoverTimer.current);hoverTimer.current=undefined}
 function clearHover(){cancelHoverTimer();setHoverId(undefined)}
 function showHover(item:MapItem){cancelHoverTimer();setHoverId(item.id)}
 function delayHover(){cancelHoverTimer();hoverTimer.current=setTimeout(()=>setHoverId(undefined),400)}
 function closePopup(){clearHover();setPopupId(undefined)}
 function wheelMode(event:MapWheelEvent,pointerType='mouse'){const next=mapWheelState(wheelRef.current,event,pointerType);wheelRef.current=next;setWheelActive(next)}
 function exit(){wheelMode('escape');closePopup()}
 function activate(group:MapItem[]){const current=group.findIndex(m=>m.id===popupId);choose(group[(current+1)%group.length])}
 function choose(item:MapItem,recenter=true){
  halt();setSelectedId(item.id);clearHover();setPopupId(item.id)
  if(recenter&&item.point){
   const [x,y]=projectMap(item.point.lon,item.point.lat,frame,viewport)
   if(x<55||x>MAP_WIDTH-55||y<55||y>MAP_HEIGHT-55)setView(clampMap({...frame,lon:item.point.lon,lat:item.point.lat},viewport))
  }
 }
 function halt(){if(animation.current!==undefined){cancelAnimationFrame(animation.current);animation.current=undefined}}
 function animate(next:MapFrame){
  halt();const from=frameRef.current
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){setView(next);return}
  const start=performance.now()
  const tick=(now:number)=>{const p=Math.min(1,(now-start)/180),e=1-(1-p)**3
   setView(clampMap({lon:from.lon+(next.lon-from.lon)*e,lat:from.lat+(next.lat-from.lat)*e,scale:from.scale+(next.scale-from.scale)*e},viewportRef.current))
   if(p<1)animation.current=requestAnimationFrame(tick);else animation.current=undefined
  };animation.current=requestAnimationFrame(tick)
 }
 function pan(x:number,y:number){halt();setView(panMapFrame(frameRef.current,-x,y,viewportRef.current))}
 function zoom(factor:number){animate(zoomMapFrame(frameRef.current,factor,undefined,undefined,viewportRef.current))}
 function localPoint(e:{clientX:number;clientY:number},svg:SVGSVGElement):Pointer{
  const matrix=svg.getScreenCTM()
  if(matrix){const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());return {x:p.x,y:p.y}}
  const rect=svg.getBoundingClientRect(),v=viewportRef.current
  return {x:(e.clientX-rect.left)*v.width/rect.width,y:(e.clientY-rect.top)*v.height/rect.height}
 }
 const middle=(a:Pointer,b:Pointer)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
 const distance=(a:Pointer,b:Pointer)=>Math.hypot(a.x-b.x,a.y-b.y)
 function pointerDown(e:ReactPointerEvent<SVGSVGElement>){
  if(e.button!==0)return
  wheelMode('press',e.pointerType)
  const marker=(e.target as Element).closest<SVGGElement>('g[data-map-marker]')
  if(marker&&e.pointerType!=='touch')return
  halt()
  const point=localPoint(e,e.currentTarget)
  if(!pointers.current.size){gestureStart.current=point;gestureMoved.current=false;gestureMarker.current=marker?.dataset.mapMarker; if(!marker)closePopup()}
  else{gestureMoved.current=true;gestureMarker.current=undefined;closePopup()}
  pointers.current.set(e.pointerId,point);e.currentTarget.setPointerCapture(e.pointerId)
  if(e.pointerType!=='touch')e.currentTarget.focus({preventScroll:true})
 }
 function pointerMove(e:ReactPointerEvent<SVGSVGElement>){
  const prev=pointers.current.get(e.pointerId);if(!prev)return
  const next=localPoint(e,e.currentTarget);const old=[...pointers.current.values()]
  pointers.current.set(e.pointerId,next);const fresh=[...pointers.current.values()]
  const origin=gestureStart.current
  if(old.length>=2||origin&&Math.hypot(next.x-origin.x,next.y-origin.y)>5){gestureMoved.current=true;setDragging(true);clearHover();setPopupId(undefined)}
  if(!gestureMoved.current)return
  let updated:MapFrame
  if(old.length>=2&&fresh.length>=2){
   const a=middle(old[0],old[1]),b=middle(fresh[0],fresh[1])
   updated=pinchMapFrame(frameRef.current,distance(fresh[0],fresh[1])/Math.max(1,distance(old[0],old[1])),a.x,a.y,b.x,b.y,viewportRef.current)
  }else updated=panMapFrame(frameRef.current,next.x-prev.x,next.y-prev.y,viewportRef.current)
  frameRef.current=updated;setView(updated)
 }
 function releasePointer(e:ReactPointerEvent<SVGSVGElement>){
  const had=pointers.current.delete(e.pointerId)
  if(!had)return
  if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId)
  if(!pointers.current.size){
   setDragging(false)
   if(e.pointerType==='touch'){
    lastTouch.current=Date.now()
    const marker=gestureMarker.current
    const group=groups.find(g=>g.some(m=>m.id===marker))
    if(e.type==='pointerup'&&!gestureMoved.current&&group)activate(group)
   }
   gestureMarker.current=undefined;gestureStart.current=undefined
  }
 }
 useEffect(()=>{
  const svg=svgRef.current,canvas=canvasRef.current;if(!svg||!canvas)return
  const observer=new ResizeObserver(()=>{const r=svg.getBoundingClientRect();if(r.width>0&&r.height>0){const next=mapViewport(r.width,r.height);setViewport(old=>Math.abs(old.height-next.height)<.5?old:next)}})
  observer.observe(svg)
  const wheel=(e:WheelEvent)=>{
   if(!wheelRef.current)return
   e.preventDefault();halt()
   const point=localPoint(e,svg)
   const updated=zoomMapFrame(frameRef.current,Math.exp(-Math.max(-120,Math.min(120,e.deltaY||e.deltaX))*.004),point.x,point.y,viewportRef.current)
   frameRef.current=updated;setView(updated)
  }
  const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'&&(wheelRef.current||canvas.contains(document.activeElement))){exit();if(canvas.contains(document.activeElement)&&(document.activeElement instanceof HTMLElement||document.activeElement instanceof SVGElement))document.activeElement.blur()}}
  const blur=()=>{wheelMode('blur');closePopup()}
  svg.addEventListener('wheel',wheel,{passive:false});document.addEventListener('keydown',escape);window.addEventListener('blur',blur)
  return()=>{observer.disconnect();svg.removeEventListener('wheel',wheel);document.removeEventListener('keydown',escape);window.removeEventListener('blur',blur);halt();cancelHoverTimer()}
 },[hasPoints])
 const stopLabel=(item:MapItem)=>item.kind==='stop'?t('Stop','మజిలీ')+' '+((item.index??0)+1):t('Sight','సందర్శన స్థలం')
 const itemLabel=(item:MapItem)=>stopLabel(item)+': '+item.name
 const toggle=(next:boolean)=>{halt();setShowSights(next);setView(undefined);closePopup();if(!next&&selected?.kind==='sight')setSelectedId(stops[0]?.id??'')}
 const labels=groups.filter(g=>g.some(m=>m.kind==='stop')).sort((a,b)=>Number(b.some(m=>m.id===active?.id))-Number(a.some(m=>m.id===active?.id)))
 const labelIds=new Set<string>();const boxes:{left:number;right:number;top:number;bottom:number}[]=[]
 for(const group of labels){const m=group.find(x=>x.id===active?.id)??group.find(x=>x.kind==='stop');if(!m?.point)continue;const [x,y]=projectMap(m.point.lon,m.point.lat,frame,viewport);if(x<15||x>MAP_WIDTH-15||y<25||y>MAP_HEIGHT-15)continue;const width=m.name.length*9+12;const right=x>MAP_WIDTH*.68;const box={left:right?x-23-width:x+18,right:right?x-18:x+23+width,top:y-32,bottom:y-6};if(box.left<0||box.right>MAP_WIDTH||boxes.some(b=>b.left<box.right&&b.right>box.left&&b.top<box.bottom&&b.bottom>box.top))continue;boxes.push(box);labelIds.add(group[0].id)}
 return <section className={styles.root} lang={locale} aria-label={t('Regional route map','ప్రాంతీయ మార్గం')}>
  <div className={styles.top}><p className={styles.intro}>{t('Explore the route at your own pace. Select a marker to see itinerary details.','మార్గాన్ని మీకు నచ్చిన విధంగా చూడండి. వివరాల కోసం గుర్తును ఎంచుకోండి.')}</p>{sights.length>0&&<label className={styles.toggle}><input type="checkbox" checked={showSights} onChange={e=>toggle(e.target.checked)}/>{t('Show sights','సందర్శన స్థలాలు')}</label>}</div>
  {hasPoints?<><div ref={canvasRef} className={styles.canvas} data-active={wheelActive} onPointerEnter={e=>wheelMode('enter',e.pointerType)} onPointerLeave={()=>{wheelMode('leave');closePopup()}}>
   <svg ref={svgRef} className={styles.map} data-dragging={dragging} viewBox={'0 0 '+MAP_WIDTH+' '+MAP_HEIGHT} role="group" aria-label={t('Geographic route map. Use arrow keys to pan, plus and minus to zoom.','భౌగోళిక మార్గం. బాణం కీలతో కదపండి, ప్లస్ మైనస్ కీలతో జూమ్ చేయండి.')} tabIndex={0} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={releasePointer} onPointerCancel={releasePointer} onLostPointerCapture={releasePointer} onKeyDown={e=>{
    if(e.target!==e.currentTarget)return
    const moves:Record<string,[number,number]>={ArrowLeft:[-70,0],ArrowRight:[70,0],ArrowUp:[0,70],ArrowDown:[0,-70]}
    if(moves[e.key]){e.preventDefault();pan(...moves[e.key])}
    else if(e.key==='+'||e.key==='='){e.preventDefault();zoom(1.3)}
    else if(e.key==='-'){e.preventDefault();zoom(1/1.3)}
    else if(e.key==='Escape')exit()
   }}>
    <title>{t('South India route overview','దక్షిణ భారత మార్గం')}</title>
    <defs><linearGradient id="route-sea" x2="0" y2="1"><stop stopColor="#e0f1f5"/><stop offset="1" stopColor="#bddce8"/></linearGradient></defs>
    <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="#e9ecea"/>
    <rect x={coverageLeft} y={coverageTop} width={coverageRight-coverageLeft} height={coverageBottom-coverageTop} fill="url(#route-sea)" aria-hidden="true"/>
    {(coverageLeft>2||coverageTop>2)&&<text x={Math.max(8,coverageLeft+8)} y={Math.max(15,coverageTop+15)} fontSize="9" fill="#61726b" aria-hidden="true">Offline regional coverage</text>}
    {regions.map((d,i)=><path key={i} d={d} className={styles.land} fillRule="evenodd" aria-hidden="true"/>)}
    {stateBorders.map((border,i)=><path key={i} d={border.path} className={styles.boundary} data-relevant={border.active} aria-hidden="true"/>)}
    <g aria-hidden="true">{water.rivers.map((river,i)=><path key={'river-'+i} d={river.path} className={styles.river}/>)}{water.lakes.map((lake,i)=><path key={'lake-'+i} d={lake.path} className={styles.lake} fillRule="evenodd"/>)}</g>
    {frame.scale>=90&&Array.from(riverLabels.entries()).map(([name,[x,y]])=><text key={name} className={styles.riverLabel} x={x} y={y-4} aria-hidden="true">{name}</text>)}
    {stateLabelLocations.map(state=>{const [x,y]=projectMap(state.lon,state.lat,frame,viewport);return x>25&&x<MAP_WIDTH-25&&y>20&&y<MAP_HEIGHT-20?<text key={state.name} className={styles.stateLabel} data-relevant={activeStates.has(state.name)} x={x} y={y} textAnchor="middle" aria-hidden="true">{state.name}</text>:null})}
    {[{name:'Arabian Sea',lon:73,lat:11.9},{name:'Bay of Bengal',lon:83.5,lat:12.8}].map(sea=>{const [x,y]=projectMap(sea.lon,sea.lat,frame,viewport);return <text key={sea.name} className={styles.seaLabel} x={x} y={y} textAnchor="middle" aria-hidden="true">{sea.name}</text>})}
    {indexedRouteSegments(stops).sort((a,b)=>Number(segmentSelected(a.fromIndex,a.toIndex))-Number(segmentSelected(b.fromIndex,b.toIndex))).map(seg=>{const [x1,y1]=projectMap(seg.from.lon,seg.from.lat,frame,viewport),[x2,y2]=projectMap(seg.to.lon,seg.to.lat,frame,viewport);return <g key={seg.fromIndex} aria-hidden="true"><line className={styles.pathHalo} x1={x1} y1={y1} x2={x2} y2={y2}/><line className={styles.path} data-selected={segmentSelected(seg.fromIndex,seg.toIndex)} x1={x1} y1={y1} x2={x2} y2={y2}/></g>})}
    {groups.map(group=>{
      const marker=group.find(m=>m.id===selected?.id)??group.find(m=>m.kind==='stop')??group[0]
      const [x,y]=projectMap(marker.point!.lon,marker.point!.lat,frame,viewport)
      if(x<12||x>MAP_WIDTH-12||y<12||y>MAP_HEIGHT-12)return null
      const isActive=group.some(m=>m.id===active?.id)
      const numbers=group.filter(m=>m.kind==='stop').map(m=>(m.index??0)+1).join('/')
      const label=numbers||'•'
      const open=()=>activate(group)
      return <g key={group.map(m=>m.id).join('-')} role="button" tabIndex={0} aria-label={group.map(itemLabel).join('; ')} aria-pressed={isActive} className={styles.marker} data-active={isActive} data-kind={numbers?'stop':'sight'} transform={'translate('+x+' '+y+')'} onMouseEnter={()=>showHover(marker)} onMouseLeave={delayHover} onFocus={()=>showHover(marker)} onBlur={delayHover} data-map-marker={marker.id} onClick={()=>{if(Date.now()-lastTouch.current>600)open()}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}else if(e.key==='Escape'){e.stopPropagation();exit()}}}>
       <title>{group.map(itemLabel).join('; ')}</title><circle className={styles.hit} r={25}/><circle className={styles.pin} r={label.length>2?19:15}/><text className={styles.number} textAnchor="middle" dy=".34em" aria-hidden="true">{label}</text>{labelIds.has(group[0].id)&&<text className={styles.markerLabel} x={x>MAP_WIDTH*.68?-23:23} y={-18} textAnchor={x>MAP_WIDTH*.68?'end':'start'} aria-hidden="true">{marker.name}</text>}
      </g>
    })}
    <g aria-hidden="true" className={styles.scaleBar} transform={'translate(42 24)'}><path d={'M0 -4V0H'+scaleBar.pixels+'V-4'}/><text x={scaleBar.pixels/2} y="-7" textAnchor="middle">~{scaleBar.km} km</text></g>
    <g aria-hidden="true" className={styles.compass} transform="translate(21 19)"><text x="0" y="0" textAnchor="middle">N</text><path d="M0 5 L-5 18 L0 15 L5 18 Z"/></g>
   </svg>
   {popup&&popupVisible&&<div className={styles.popup} data-side={anchor[0]<MAP_WIDTH*.4?'right':anchor[0]>MAP_WIDTH*.6?'left':'center'} data-vertical={anchor[1]>MAP_HEIGHT*.55?'above':'below'} style={{'--anchor-x':(anchor[0]/MAP_WIDTH*100)+'%','--anchor-y':(anchor[1]/MAP_HEIGHT*100)+'%'} as React.CSSProperties} onMouseEnter={cancelHoverTimer} onMouseLeave={delayHover} onKeyDown={e=>{if(e.key==='Escape')exit()}} aria-live="polite">
    <button type="button" className={styles.close} aria-label={t('Close map details','వివరాలు మూసివేయండి')} onClick={closePopup}>×</button>
    <small>{stopLabel(popup)}{popup.days.length?' · '+t('Day','రోజు')+' '+popup.days.join(', '):''}</small><strong lang="en">{popup.name}</strong>
    {popup.days.length>0&&<p lang="en">{(tour.itinerary??[]).filter(d=>popup.days.includes(d.day)).map(d=>d.title).slice(0,2).join(' · ')}</p>}
    {popup.kind==='stop'&&popup.index!==undefined&&stops[popup.index+1]&&<p>{t('Next:','తదుపరి:')} <span lang="en">{stops[popup.index+1].name}</span></p>}
    {popup.kind==='sight'&&sights[sights.findIndex(item=>item.id===popup.id)+1]&&<p>Next visit: <span lang="en">{sights[sights.findIndex(item=>item.id===popup.id)+1].name}</span></p>}
    {popup.areaLabel?<p>Approximate {popup.areaLabel} area. Exact attraction and pickup locations are not verified.</p>:popup.point?.area&&<p>Approximate area, not a pickup location.</p>}
    {popup.point?<a href={popup.point.source} target="_blank" rel="noopener noreferrer">{t('Location source','స్థానం మూలం')}</a>:<p role="status">{t('Location coordinates not verified.','స్థాన నిర్దేశాంకాలు ధృవీకరించలేదు.')}</p>}
   </div>}
   <div className={styles.controls} aria-label={t('Map controls','మ్యాప్ నియంత్రణలు')}>
    <button type="button" aria-label={t('Zoom in','పెద్దది చేయండి')} onClick={()=>zoom(1.3)} disabled={frame.scale>=1600}>+</button>
    <button type="button" aria-label={t('Zoom out','చిన్నది చేయండి')} onClick={()=>zoom(1/1.3)} disabled={frame.scale<=minMapScale(viewport)+.001}>−</button>
    <button type="button" aria-label={t('Fit route','మార్గాన్ని చూపండి')} onClick={()=>{halt();setView(undefined);closePopup()}} title={t('Fit route','మార్గాన్ని చూపండి')}>⌖</button>
    <button type="button" aria-label={t('Show regional context','ప్రాంతాన్ని చూపండి')} onClick={()=>{closePopup();animate(clampMap({lon:78.5,lat:13.5,scale:minMapScale(viewport)},viewport))}} title={t('Show regional context','ప్రాంతాన్ని చూపండి')}>⊞</button>
   </div>

   <div className={styles.mapNav} aria-label={t('Itinerary stop navigation','ప్రయాణ స్టాప్‌ల నావిగేషన్')}>
    <button type="button" aria-label={t('Previous stop','మునుపటి స్టాప్')} disabled={cursor<=0} onClick={()=>cursor>0&&choose(sequence[cursor-1])}>&lsaquo;</button>
    <label><span className={styles.srOnly}>{t('Choose itinerary stop','ప్రయాణ స్టాప్ ఎంచుకోండి')}</span><select value={selected?.id??''} onChange={e=>{const item=items.find(m=>m.id===e.target.value);if(item)choose(item)}}>{stops.map(item=><option key={item.id} value={item.id}>{(item.index??0)+1}. {item.name}{item.areaLabel?' (area)':item.point?'':' (not mapped)'}</option>)}{showSights&&sights.map(item=><option key={item.id} value={item.id}>{item.days.length?'Day '+item.days.join(', ')+' - ':''}{item.name}{item.areaLabel?' (area)':item.point?'':' (not mapped)'}</option>)}</select></label>
    <button type="button" aria-label={t('Next stop','తదుపరి స్టాప్')} disabled={cursor===-1||cursor>=sequence.length-1} onClick={()=>cursor>=0&&cursor<sequence.length-1&&choose(sequence[cursor+1])}>&rsaquo;</button>
   </div>
   {wheelActive&&<button className={styles.exitMap} type="button" onClick={exit}>{t('Exit map','మ్యాప్ నుండి బయటకు')}</button>}
  </div><div className={styles.legend}><span>{wheelActive?t('Scroll to zoom; Esc or leave to exit.','జూమ్ చేయడానికి స్క్రోల్ చేయండి; బయటకు వెళ్లడానికి Esc నొక్కండి.'):t('Scroll over map to zoom; drag or pinch to explore.','జూమ్ చేయడానికి మ్యాప్ పై స్క్రోల్ చేయండి; డ్రాగ్ లేదా పించ్ చేయండి.')}</span><span><i aria-hidden="true"/>{t('Illustrative stop order, not actual roads or pickup locations.','ఇది స్టాప్ క్రమం మాత్రమే; అసలు రహదారులు లేదా పికప్ ప్రదేశాలు కాదు.')}</span></div></>:<p className={styles.note}>{t('Stop coordinates are not verified. Refer to the package itinerary.','స్టాప్ స్థానాలు ధృవీకరించబడలేదు. ప్యాకేజీ ప్రయాణ ప్రణాళికను చూడండి.')}</p>}
  <p className={styles.credit}><a href={landAttribution.license} target="_blank" rel="noopener noreferrer">Natural Earth (public domain)</a> · {t('Generalized geographic and internal state boundaries. Not a survey or street map.','సాధారణ భౌగోళిక, రాష్ట్ర సరిహద్దులు. సర్వే లేదా వీధి మ్యాప్ కాదు.')}</p>
 </section>
}
