import { notFound } from 'next/navigation'
import { Header } from '@/components/Header'
import { DestinationGrid } from '@/features/DestinationGrid'
import { TravelPhoto } from '@/components/TravelPhoto'
import styles from './destination-guide.module.css'

export default async function Destinations({searchParams}:{searchParams:Promise<{page?:string|string[]}>}) {
  const {page='1'}=await searchParams
  if(typeof page!=='string'||! /^[1-9]\d{0,4}$/.test(page)||Number(page)>10000)notFound()
  return <><Header/><main id="main-content" tabIndex={-1} className={styles.shell}>
    <div className={styles.crumb}><a href="/">Home</a><span aria-hidden="true">/</span><span>Destinations</span></div>
    <section className={styles.hero}>
      <div className={styles.heroCopy}><p className={styles.kicker}>ROAM INDIA · THE TRAVEL JOURNAL</p><h1>The many worlds of South India.</h1><p>Find the landscape that draws you in — hill country, ancient heritage, quiet backwaters or a winding stretch of coast. Get to know the places before choosing your journey.</p><a className="ri-btn ri-btn-primary mt-6" href="#discover">Explore by region ↓</a></div>
      <div className={styles.heroPhotos}>
        <div className={styles.heroPhotoTall}><TravelPhoto region="Kerala" destination="munnar" imageKey="munnar" hero sizes="(max-width:760px) 90vw, 43vw"/><span className={styles.imageCredit}>Munnar · Kerala</span></div>
        <div className={styles.heroPhoto}><TravelPhoto region="Karnataka" destination="gokarna" imageKey="gokarna"/><span className={styles.imageCredit}>Om Beach · Karnataka</span></div>
        <div className={styles.heroPhoto}><TravelPhoto region="Tamil Nadu" destination="madurai" imageKey="madurai"/><span className={styles.imageCredit}>Meenakshi Temple · Tamil Nadu</span></div>
      </div>
    </section>
    <DestinationGrid page={Number(page)} key={page}/>
    <section className={styles.banner}><div><p className={styles.kicker}>FROM DISCOVERY TO JOURNEY</p><h2>Ready to turn an idea into a route?</h2><p>Find matching curated itineraries, or plan your own combination of places and services.</p></div><a className="ri-btn ri-btn-light" href="/planner">Open trip finder →</a></section>
  </main></>
}