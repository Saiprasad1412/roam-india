'use client'
import {useEffect,useRef,useState} from 'react'
import {TravelPhoto} from '@/components/TravelPhoto'
import type {Region} from './destinationGuide'
import {destinationGalleryPhotos,nextGalleryPhoto} from './destinationGalleryData'
import styles from './DestinationGallery.module.css'

export function DestinationGallery({slug,region,place}:{slug:string;region:Region;place:string}){
 const photos=destinationGalleryPhotos(slug),hero=photos[0]
 const [open,setOpen]=useState(false),[index,setIndex]=useState(0)
 const dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null),close=useRef<HTMLButtonElement>(null)
 const current=photos[index]??hero
 const move=(delta:number)=>setIndex(i=>nextGalleryPhoto(i,delta,photos.length))
 useEffect(()=>{
  if(open&&dialog.current&&!dialog.current.open){dialog.current.showModal();close.current?.focus({preventScroll:true})}
 },[open])
 function dismiss(){if(dialog.current?.open)dialog.current.close();else setOpen(false)}
 if(!hero)return null
 return <div className={styles.hero}>
   <TravelPhoto region={region} destination={slug} imageKey={hero.key} hero sizes="(max-width:760px) 90vw, 49vw"/>
   <span className={styles.caption}>{hero.caption}</span>
   {photos.length>=2&&<button ref={trigger} type="button" className={styles.open} aria-haspopup="dialog" onClick={()=>{setIndex(0);setOpen(true)}}>View {photos.length} photos</button>}
   {open&&photos.length>=2&&<dialog ref={dialog} className={styles.dialog} aria-label={place+' destination photographs'}
    onClose={()=>{setOpen(false);trigger.current?.focus({preventScroll:true})}} onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}}}>
    <div className={styles.top}><div><h2>{place}</h2><p aria-live="polite">{index+1} of {photos.length} · {current.caption}</p></div><button type="button" ref={close} onClick={dismiss}>Close</button></div>
    <figure className={styles.frame}><TravelPhoto key={current.key} region={region} imageKey={current.key} sizes="(max-width:760px) 90vw, 850px"/><figcaption className={styles.photoLabel}>{current.caption} · {current.context}</figcaption></figure>
    <div className={styles.controls}><button type="button" onClick={()=>move(-1)}>Previous</button><a href="/photo-credits">Photo credits</a><button type="button" onClick={()=>move(1)}>Next</button></div>
    <nav className={styles.thumbs} aria-label="Choose photographs">{photos.map((photo,i)=><button key={photo.key} type="button" aria-label={'View '+photo.caption} aria-pressed={i===index} onClick={()=>setIndex(i)}><TravelPhoto region={region} imageKey={photo.key} sizes="90px"/></button>)}</nav>
    <p className={styles.note}>Photographs illustrate the named destination and route-area context, not guaranteed itinerary inclusions.</p>
   </dialog>}
 </div>
}
