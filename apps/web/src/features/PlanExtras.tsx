'use client'
import {useState} from 'react'
import {useLocale} from '@/lib/locale'
import {TripCostCalculator} from './TripCostCalculator'
import styles from './PlanExtras.module.css'
export function PlanExtras({initialTool}:{initialTool?:string}){
 const {t}=useLocale()
 const [costLoaded,setCostLoaded]=useState(initialTool==='cost'),[costOpen,setCostOpen]=useState(initialTool==='cost')
 return <section className={styles.tools} aria-labelledby="planning-tools-title">
  <div><p className="ri-eyebrow">{t('Optional planning tool','ఐచ్ఛిక ప్రణాళిక సాధనాలు')}</p><h2 id="planning-tools-title">{t('Make your plan complete','మీ ప్రణాళికను పూర్తి చేయండి')}</h2><p>{t('Keep your itinerary above. Use the calculator when you need more detail. It does not change or save your draft automatically.','పై ప్రయాణ ప్రణాళికను అలాగే ఉంచండి. అవసరమైనప్పుడు మాత్రమే ఈ సాధనాలను ఉపయోగించండి. ఇవి మీ ప్రణాళికను స్వయంచాలకంగా మార్చవు.')}</p></div>
  <details id="trip-cost" className={styles.tool} open={costOpen} onToggle={e=>{setCostOpen(e.currentTarget.open);if(e.currentTarget.open)setCostLoaded(true)}}><summary><span><strong>{t('Trip cost calculator','ప్రయాణ ఖర్చుల లెక్కింపు')}</strong><small>{t('Estimate extra costs and split the known subtotal','అదనపు ఖర్చులు, ప్రయాణికుల ఖర్చులను అంచనా వేయండి')}</small></span><span className={styles.chevron} aria-hidden="true">+</span></summary>{costLoaded&&<div className={styles.inner}><TripCostCalculator embedded/></div>}</details>
 </section>
}
