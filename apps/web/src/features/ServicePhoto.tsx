'use client'
import {useState} from 'react'
import {travelImageSources} from '@/lib/travelImageSources'
import styles from './ServicesEditorial.module.css'

export function ServicePhoto({file,caption,priority=false}:{file?:string;caption:string;priority?:boolean}){
  const [failed,setFailed]=useState<string>()
  const missing=!file||failed===file
  return <figure className={styles.photo}>
    {missing?<div className={styles.photoUnavailable}>Photo unavailable</div>:<img {...travelImageSources(file)} sizes={priority?'(max-width:760px) 100vw, 55vw':'(max-width:640px) 92vw, 33vw'} decoding={priority?'sync':'async'} alt="" loading={priority?'eager':'lazy'} fetchPriority={priority?'high':'auto'} onError={()=>setFailed(file)}/>}
    {!missing&&<figcaption>{caption}</figcaption>}
  </figure>
}
