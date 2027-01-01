import { notFound } from 'next/navigation'
import { Header } from '@/components/Header'
import { DestinationText } from '@/features/DestinationText'
import { DestinationGrid } from '@/features/DestinationGrid'
import { TravelPhoto } from '@/components/TravelPhoto'
import styles from './destination-guide.module.css'

export default async function Destinations({searchParams}:{searchParams:Promise<{page?:string|string[]}>}) {
  const {page='1'}=await searchParams
  if(typeof page!=='string'||! /^[1-9]\d{0,4}$/.test(page)||Number(page)>10000)notFound()
  return <><Header/><main id="main-content" tabIndex={-1} className={styles.shell} lang="en">
    <div className={styles.crumb}><a href="/"><DestinationText en={"Home"} te={"\u0c39\u0c4b\u0c2e\u0c4d"}/></a><span aria-hidden="true">/</span><span><DestinationText en={"Destinations"} te={"\u0c17\u0c2e\u0c4d\u0c2f\u0c38\u0c4d\u0c25\u0c3e\u0c28\u0c3e\u0c32\u0c41"}/></span></div>
    <section className={styles.hero}>
      <div className={styles.heroCopy}><p className={styles.kicker}><DestinationText en="Destination guides" te="గమ్యస్థాన మార్గదర్శినులు"/></p><h1><DestinationText en={"The many worlds of South India."} te={"\u0c26\u0c15\u0c4d\u0c37\u0c3f\u0c23 \u0c2d\u0c3e\u0c30\u0c24\u0c02\u0c32\u0c4b \u0c0e\u0c28\u0c4d\u0c28\u0c4b \u0c05\u0c02\u0c26\u0c2e\u0c48\u0c28 \u0c2a\u0c4d\u0c30\u0c26\u0c47\u0c36\u0c3e\u0c32\u0c41."}/></h1><p><DestinationText en="Learn about the places, when to go and what to explore before choosing a tour." te="టూర్‌ను ఎంచుకునే ముందు ప్రదేశాలు, ఎప్పుడు వెళ్లాలి, ఏమి చూడాలి అన్నది తెలుసుకోండి."/></p><a className="ri-btn ri-btn-primary mt-6" href="#discover"><DestinationText en="Browse destination guides" te="గమ్యస్థాన మార్గదర్శినులు చూడండి"/> ↓</a></div>
      <div className={styles.heroPhotos}>
        <div className={styles.heroPhotoTall}><TravelPhoto region="Kerala" destination="munnar" imageKey="munnar" hero sizes="(max-width:760px) 90vw, 43vw"/><span className={styles.imageCredit}>Munnar · Kerala</span></div>
        <div className={styles.heroPhoto}><TravelPhoto region="Karnataka" destination="gokarna" imageKey="gokarna"/><span className={styles.imageCredit}>Om Beach · Karnataka</span></div>
        <div className={styles.heroPhoto}><TravelPhoto region="Tamil Nadu" destination="madurai" imageKey="madurai"/><span className={styles.imageCredit}>Meenakshi Temple · Tamil Nadu</span></div>
      </div>
    </section>
    <DestinationGrid page={Number(page)} key={page}/>
  </main></>
}