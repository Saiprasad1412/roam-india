'use client'
import {usePackageText} from './packageLocale'
import {useRef,useState} from 'react'
import type {Tour} from '../../../../contracts/catalog'
import {TravelPhoto} from '@/components/TravelPhoto'
import {WishlistHeart} from './Wishlist'
import {travelImageSources} from '@/lib/travelImageSources'
import './package-gallery.css'
const credits:Record<string,string>={'gokarna':'Axis of eran','murudeshwar':'Ratishsn','mysuru':'Ikode','coorg':'Rudolphfurtado','madurai':'Vyacheslav Argenberg','warangal':'Torchtelangana','vizag':'Av9','munnar':'Jee & Rani Nature Photography','rameswaram':'JVN5871','udupi-temple':'Avinashisonline','malpe-beach':'Akshatha prabhu','borra-caves':'Pinakpani','mattupetty-dam':'Akshayas1993','thekkady':'Jigyasu','kodaikanal-lake':'ACKSEN','ramanathaswamy':'Wanderlusts','araku-mist':'Drashokk','hyderabad':'MusthafaJ','kerala':'Dileep M','kerala-hero':'Jayanth Muppaneni'}
export function galleryPhotos(tour:Tour){
 const fallback:Record<string,string>={alappuzha:'kerala',araku:'araku-mist',hyderabad:'hyderabad',gokarna:'murudeshwar',mysuru:'mysuru',vizag:'vizag',warangal:'warangal',munnar:'munnar',madurai:'madurai',rameswaram:'rameswaram'}
 const primary=tour.slug==='canal-stay'?'kerala-hero':tour.image_key||fallback[tour.destination]||null
 const photos:{key:string|null;label:string}[]=[{key:primary,label:'Destination reference photograph for '+tour.place}]
 for(const day of tour.itinerary||[])for(const sight of day.sights||[]){if(sight.image_key&&!photos.some(p=>p.key===sight.image_key))photos.push({key:sight.image_key,label:sight.image_label||sight.title})}
 return photos.slice(0,7)
}
function Icon({name}:{name:'share'|'prev'|'next'|'close'|'expand'}){
 const paths={share:'M12 16V3m-5 5 5-5 5 5M5 12v8h14v-8',prev:'m15 5-7 7 7 7',next:'m9 5 7 7-7 7',close:'m6 6 12 12M18 6 6 18',expand:'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5'}
 return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>
}
function Credit({file}:{file:string|null}){return file&&credits[file]?<a className="ri-photo-inline-credit" href="/photo-credits" aria-label={'Photo credit: '+credits[file]+'. Full source and license'}>Photo: {credits[file]}</a>:null}
export function PackageGallery({tour}:{tour:Tour}){
 const {locale,tr}=usePackageText(),photos=galleryPhotos(tour)
 const [index,setIndex]=useState(0),[copied,setCopied]=useState(''),[showLink,setShowLink]=useState(false)
 const dialog=useRef<HTMLDialogElement>(null),openButton=useRef<HTMLButtonElement>(null),touchStart=useRef<number|null>(null)
 const move=(n:number)=>setIndex(i=>(i+n+photos.length)%photos.length),current=photos[index]||photos[0]
 const shareURL=typeof window==='undefined'?'':location.origin+'/packages/'+tour.slug
 async function share(){try{const url=location.origin+'/packages/'+tour.slug;if(navigator.share){await navigator.share({title:tour.title,url});setCopied('Link shared.')}else{await navigator.clipboard.writeText(url);setCopied('Trip link copied.')}}catch{setShowLink(true);setCopied('Copy the package link below.')}}
 function close(){dialog.current?.close();openButton.current?.focus()}
 const start=(e:React.TouchEvent)=>{touchStart.current=e.touches[0]?.clientX??null}
 const end=(e:React.TouchEvent)=>{if(touchStart.current!==null){const delta=(e.changedTouches[0]?.clientX??touchStart.current)-touchStart.current;if(Math.abs(delta)>48&&photos.length>1)move(delta<0?1:-1)}touchStart.current=null}
 return <section lang={locale} className="ri-package-gallery" aria-label={tr('Package photo gallery')}>
 <div className="ri-gallery-stage" data-photo={current.key||undefined} onTouchStart={start} onTouchEnd={end}><TravelPhoto key={String(current.key)} region={tour.region} destination={tour.destination} imageKey={current.key} hero={index===0} sizes="(max-width:760px) 92vw, 56vw"/><WishlistHeart tour={tour}/><button type="button" className="ri-gallery-share" aria-label={tr('Share trip')} onClick={()=>void share()}><Icon name="share"/></button><Credit file={current.key}/><div className="ri-gallery-controls"><span>{index+1} / {photos.length}</span><button ref={openButton} type="button" aria-label={tr('Open full-screen photo gallery')} onClick={()=>dialog.current?.showModal()}><Icon name="expand"/></button></div>{photos.length>1&&<><button className="ri-gallery-prev" type="button" aria-label={tr('Previous photo')} onClick={()=>move(-1)}><Icon name="prev"/></button><button className="ri-gallery-next" type="button" aria-label={tr('Next photo')} onClick={()=>move(1)}><Icon name="next"/></button></>}</div>
 <p lang="en" className="ri-gallery-caption">{current.label}</p>
 {photos.length>1&&<div className="ri-gallery-thumbs" aria-label={tr('Choose photograph')}>{photos.map((p,i)=><button key={i} type="button" aria-label={tr('View photo')+' '+(i+1)+': '+p.label} aria-pressed={i===index} onFocus={()=>setIndex(i)} onPointerEnter={e=>{if(e.pointerType==='mouse')setIndex(i)}} onClick={()=>setIndex(i)}><TravelPhoto region={tour.region} destination={tour.destination} imageKey={p.key} sizes="100px"/></button>)}</div>}
 {copied&&<p role="status" className="text-sm text-muted">{tr(copied)}</p>}{showLink&&<label className="text-xs text-muted">{tr('Public package link')}<input className="w-full min-h-11 border rounded-lg p-2 text-sm" readOnly value={shareURL} onFocus={e=>e.currentTarget.select()}/></label>}
 <dialog ref={dialog} aria-label={tr('Package photographs')} className="ri-gallery-dialog ri-gallery-viewer" onClose={()=>openButton.current?.focus()} onKeyDown={e=>{if(e.key==='ArrowLeft'){e.preventDefault();move(-1)}else if(e.key==='ArrowRight'){e.preventDefault();move(1)}}}>
 <div className="ri-gallery-dialog-image" onTouchStart={start} onTouchEnd={end}>{current.key?<img {...travelImageSources(current.key)} alt={current.label} sizes="90vw"/>:<TravelPhoto region={tour.region} destination={tour.destination} hero/>}<button type="button" className="ri-gallery-close" aria-label={tr('Close')} onClick={close}><Icon name="close"/></button>{photos.length>1&&<><button type="button" className="ri-gallery-prev" aria-label={tr('Previous')} onClick={()=>move(-1)}><Icon name="prev"/></button><button type="button" className="ri-gallery-next" aria-label={tr('Next')} onClick={()=>move(1)}><Icon name="next"/></button></>}<Credit file={current.key}/><span className="ri-gallery-count">{index+1} / {photos.length}</span></div>
 <p className="ri-gallery-viewer-caption" lang="en">{current.label}</p></dialog>
 </section>
}
