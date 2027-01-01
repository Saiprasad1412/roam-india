'use client'
import {useLocale} from '@/lib/locale'
import {discoveryText} from '@/features/discoveryLocale'
import {WishlistHeart} from '@/features/Wishlist'
import {money,type Tour} from '@/features/tours'
import {packagePriceRange} from '@/features/packagePricing'
import {TravelPhoto} from './TravelPhoto'
import './package-card.css'

const descriptions:Record<string,string>={'lake-cruise':'Gentle backwater escapes','canal-stay':'Village canals and waterside stays','coffee-walk':'Valley views and coffee country','hill-trails':'Hill landscapes and nature walks','old-city':'Historic streets and city heritage','food-trail':'Local cuisine and cultural sights','south-coastal-karnataka':'Coastal towns, beaches and temples','south-mysuru-coorg':'Palace heritage and coffee hills','south-warangal-day':'Historic forts and temple architecture','south-vizag-araku':'Coastal scenery and valley landscapes','south-kerala-circuit':'Tea country, spice hills and backwaters','south-madurai-kodai':'Temple heritage and hill scenery','south-rameswaram-loop':'Pilgrimage and coastal heritage'}
export function PackageCard({tour}:{tour:Tour}){
 const {locale,t}=useLocale()
 const tx=(english:string)=>discoveryText(locale,english)
 const href='/packages/'+tour.slug
 const range=packagePriceRange(tour)
 const price=range.min===range.max?money(range.min):money(range.min)+' – '+money(range.max)
 return <article lang={locale} className="ri-listing-card ri-package-card">
  <div className="ri-listing-image ri-package-card-picture">
   <div className="relative aspect-[1.75] overflow-hidden"><TravelPhoto region={tour.region} destination={tour.destination} imageKey={tour.slug==='canal-stay'?'kerala-hero':tour.image_key}/></div>
   <WishlistHeart tour={tour}/>
  </div>
  <div className="ri-result-content ri-package-card-body">
   <p className="ri-package-card-meta"><span>{tx(tour.region)}</span><span aria-hidden="true">·</span><span>{tour.days} {tx(tour.days===1?'day':'days')}{tour.days>1?' / '+(tour.days-1)+' '+tx(tour.days===2?'night':'nights'):''}</span></p>
   <h2 lang="en"><a href={href} className="ri-package-card-link">{tour.title}</a></h2>
   <p className="ri-package-card-place" lang="en">{descriptions[tour.slug]||tour.place}</p>
   <div className="ri-package-card-bottom">
    <div className="ri-package-card-price"><strong>{price}</strong><small>{t('Estimate per person','ఒక్కొక్కరికి అంచనా ధర')}</small></div>
    <span aria-hidden="true" className="ri-package-card-arrow">→</span>
   </div>
  </div>
 </article>
}
