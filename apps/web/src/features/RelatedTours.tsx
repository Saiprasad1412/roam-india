'use client'
import {useEffect,useRef,useState} from 'react'
import type {Tour,TourTier} from '../../../../contracts/catalog'
import {TravelPhoto} from '@/components/TravelPhoto'
import {money} from './tours'
import {findRelated} from './relatedMatch'
import {experienceSummary} from './routeHighlights'
export function RelatedTours({tour,tier}:{tour:Tour;tier:TourTier}){
 const [rows,setRows]=useState<Tour[]>([])
 const [chosen,setChosen]=useState<Tour|null>(null)
 const dialog=useRef<HTMLDialogElement>(null)
 useEffect(()=>{
  const controller=new AbortController()
  fetch('/api/packages?'+new URLSearchParams({region:tour.region,limit:'24',view:'compare'}),{cache:'no-store',signal:controller.signal}).then(async r=>{if(!r.ok)throw Error();const data=await r.json();if(!controller.signal.aborted&&Array.isArray(data.items))setRows(data.items)}).catch(()=>{})
  return ()=>controller.abort()
 },[tour.slug,tour.region])
 useEffect(()=>{if(chosen&&!dialog.current?.open)dialog.current?.showModal()},[chosen])
 const matches=findRelated(tour,rows)
 if(!matches.length)return null
 const price=(t:Tour)=>t.tiers?.[tier]?money(t.tiers[tier]!.price)+' / person':'Tier not listed'
 const rowsFor=(t:Tour)=>[t.route_stops?.join(' → ')||t.place,t.days+' days',t.pickup+' → '+(t.end_city||t.pickup),price(t),t.tiers?.[tier]?.stay||'Not listed',t.tiers?.[tier]?.meals||'Not listed',t.tiers?.[tier]?.transport||'Not listed',experienceSummary(t,tier),t.tiers?.[tier]?.pace||'Not listed']
 const labels=['Route','Duration','Route start & end','Same tier price (estimate)','Stay','Meals','Transport','Experiences','Pacing']
 const first=rowsFor(tour),second=chosen?rowsFor(chosen):[]
 return <section className="ri-related-section mt-8"><div className="ri-section-heading"><div><p className="ri-eyebrow">Similar journeys</p><h2>Another way to explore</h2><p>Compare trips only when their destination or sightseeing route and duration are genuinely related.</p></div></div>
 <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{matches.map(({candidate,match})=><article className="ri-related-card" key={candidate.slug}><a href={'/packages/'+candidate.slug} className="ri-related-image" aria-label={'Explore '+candidate.title}><TravelPhoto region={candidate.region} destination={candidate.destination} imageKey={candidate.slug==='canal-stay'?'kerala-hero':candidate.image_key}/></a><div className="ri-related-body"><p className="ri-eyebrow">{match!.reason}</p><h3><a href={'/packages/'+candidate.slug}>{candidate.title}</a></h3><p>{candidate.days} days · {candidate.route_stops?.join(' → ')||candidate.place}</p><strong>{price(candidate)}</strong><button type="button" className="ri-btn ri-btn-outline w-full mt-3" onClick={()=>setChosen(candidate)}>Compare with this trip</button></div></article>)}</div>
 <dialog ref={dialog} aria-labelledby="similar-comparison-title" onClose={()=>setChosen(null)} className="ri-plan-dialog m-auto w-[94vw] max-w-4xl max-h-[90dvh] overflow-auto rounded-2xl bg-canvas p-4 lg:p-6 text-ink backdrop:bg-ink/60"><form method="dialog" className="sticky top-0 z-10 flex items-center gap-3 justify-between p-3 bg-white rounded-xl mb-4"><div><p className="ri-eyebrow">Related route · {tier} tier</p><h2 id="similar-comparison-title" className="font-bold text-xl">Compare similar trips</h2></div><button className="ri-btn ri-btn-outline">Close</button></form>{chosen&&<><div className="ri-tier-table overflow-x-auto rounded-xl border border-ink/10" tabIndex={0}><table className="w-full text-left text-sm"><thead><tr><th scope="col">At a glance</th><th scope="col">{tour.title}</th><th scope="col">{chosen.title}</th></tr></thead><tbody className="divide-y divide-ink/10">{labels.map((label,i)=><tr key={label}><th scope="row">{label}</th><td>{first[i]}</td><td>{second[i]}</td></tr>)}</tbody></table></div><p className="text-sm text-muted mt-3">Same tier, illustrative per-person estimate. Published route start is not a confirmed door pickup. No live availability.</p><a href={'/packages/'+chosen.slug} className="ri-btn ri-btn-primary mt-4">View {chosen.title}</a></>}</dialog>
 </section>
}