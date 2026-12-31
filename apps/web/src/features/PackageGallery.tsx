'use client'
import {useRef,useState} from 'react'
import type {Tour} from '../../../../contracts/catalog'
import {TravelPhoto} from '@/components/TravelPhoto'
import {WishlistHeart} from './Wishlist'
import {travelImageSources} from '@/lib/travelImageSources'
import './package-gallery.css'
export function galleryPhotos(tour:Tour){
 const primary=tour.slug==='canal-stay'?'kerala-hero':tour.image_key||null
 const photos:{key:string|null;label:string}[]=[{key:primary,label:'Destination reference photograph for '+tour.place}]
 for(const day of tour.itinerary||[])for(const sight of day.sights||[]){if(sight.image_key&&!photos.some(p=>p.key===sight.image_key))photos.push({key:sight.image_key,label:sight.image_label||sight.title})}
 return photos.slice(0,7)
}
export function PackageGallery({tour}:{tour:Tour}){
 const photos=galleryPhotos(tour),[index,setIndex]=useState(0),[copied,setCopied]=useState(''),[showLink,setShowLink]=useState(false)
 const dialog=useRef<HTMLDialogElement>(null),openButton=useRef<HTMLButtonElement>(null),touchStart=useRef<number|null>(null)
 const move=(n:number)=>setIndex(i=>(i+n+photos.length)%photos.length),current=photos[index]||photos[0]
 const shareURL=typeof window==='undefined'?'':location.origin+'/packages/'+tour.slug
 async function share(){try{const url=location.origin+'/packages/'+tour.slug;if(navigator.share){await navigator.share({title:tour.title,url});setCopied('Link shared.')}else{await navigator.clipboard.writeText(url);setCopied('Trip link copied.')}}catch{setShowLink(true);setCopied('Copy the package link below.')}}
 function close(){dialog.current?.close();openButton.current?.focus()}
 return <section className="ri-package-gallery" aria-label="Package photo gallery"><div className="ri-gallery-stage" onTouchStart={e=>{touchStart.current=e.touches[0]?.clientX??null}} onTouchEnd={e=>{if(touchStart.current!==null){const delta=(e.changedTouches[0]?.clientX??touchStart.current)-touchStart.current;if(Math.abs(delta)>48&&photos.length>1)move(delta<0?1:-1)}touchStart.current=null}}><TravelPhoto key={String(current.key)} region={tour.region} destination={tour.destination} imageKey={current.key} hero={index===0} sizes="(max-width:760px) 92vw, 56vw"/><span className="ri-photo-chip">{tour.days} days · {tour.days-1} nights</span><WishlistHeart tour={tour}/><div className="ri-gallery-controls"><span>{index+1} / {photos.length}</span><button ref={openButton} type="button" aria-label="Open full-screen photo gallery" onClick={()=>dialog.current?.showModal()}>View photos</button></div>{photos.length>1&&<><button className="ri-gallery-prev" type="button" aria-label="Previous photo" onClick={()=>move(-1)}>‹</button><button className="ri-gallery-next" type="button" aria-label="Next photo" onClick={()=>move(1)}>›</button></>}</div><p className="ri-gallery-caption">{current.label}</p>
 {photos.length>1&&<div className="ri-gallery-thumbs" aria-label="Choose photograph">{photos.map((p,i)=><button key={i} type="button" aria-label={`View photo ${i+1}: ${p.label}`} aria-pressed={i===index} onClick={()=>setIndex(i)}><TravelPhoto region={tour.region} destination={tour.destination} imageKey={p.key} sizes="100px"/></button>)}</div>}
 <div className="ri-gallery-actions"><button type="button" className="ri-btn ri-btn-outline" onClick={()=>void share()}>Share trip</button><a className="text-sm underline text-brand" href="/photo-credits">Photo credits</a><span role="status" className="text-sm text-muted">{copied}</span></div>{showLink&&<label className="text-xs text-muted">Public package link<input className="w-full min-h-11 border rounded-lg p-2 text-sm" readOnly value={shareURL} onFocus={e=>e.currentTarget.select()}/></label>}
 <dialog ref={dialog} aria-label="Package photographs" className="ri-gallery-dialog" onClose={()=>openButton.current?.focus()} onKeyDown={e=>{if(e.key==='ArrowLeft'){e.preventDefault();move(-1)}else if(e.key==='ArrowRight'){e.preventDefault();move(1)}}}><div className="ri-gallery-dialog-head"><div><strong>{tour.title}</strong><p>{index+1} of {photos.length}</p></div><button className="ri-btn ri-btn-outline" type="button" onClick={close}>Close</button></div><div className="ri-gallery-dialog-image">{current.key?<img {...travelImageSources(current.key)} alt={current.label} sizes="90vw"/>:<TravelPhoto region={tour.region} destination={tour.destination} hero/>}</div><div className="ri-gallery-dialog-foot"><button type="button" className="ri-btn ri-btn-outline" disabled={photos.length<2} onClick={()=>move(-1)}>Previous</button><p>{current.label}</p><button type="button" className="ri-btn ri-btn-outline" disabled={photos.length<2} onClick={()=>move(1)}>Next</button></div></dialog>
 </section>
}
