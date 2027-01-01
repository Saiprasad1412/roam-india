'use client'
import {useLocale} from '@/lib/locale'
import {discoveryText} from '@/features/discoveryLocale'
import {preferredScrollBehavior} from '@/lib/motionPreference'
import {deadlineRead} from '@/lib/deadlineRead'

import { useEffect, useRef, useState } from 'react'
import { Header } from '@/components/Header'
import {WishlistHeart} from '@/features/Wishlist'
import { TravelPhoto } from '@/components/TravelPhoto'
import styles from '../journey-tools.module.css'
import { money } from '@/features/tours'
import type { Destination, CatalogPage, TourTier } from '../../../../../contracts/catalog'
import type { Plan,Preferences } from '../../../../../contracts/planner'

const field=styles.field
const indiaDate=(offset:number)=>new Date(Date.now()+330*60000+offset*86400000).toISOString().slice(0,10)

const themes=[
  {name:'All experiences',value:'',hint:'Explore the full catalogue'},
  {name:'Coast & water',value:'coast',hint:'Backwaters, beaches and coastal towns'},
  {name:'Hills & nature',value:'nature',hint:'Tea gardens, valleys and hills'},
  {name:'Culture & heritage',value:'heritage',hint:'Temples, palaces and city walks'},
  {name:'Food & coffee',value:'food',hint:'Published tasting, food trails and plantation experiences'},
] as const
export default function Planner() {
 const {locale,t}=useLocale();const tx=(english:string)=>discoveryText(locale,english)
  const [region,setRegion]=useState('')
  const [theme,setTheme]=useState('')
  const [destination,setDestination]=useState('')
  const [days,setDays]=useState(3)
  const [tier,setTier]=useState<TourTier|''>('')
  const [flexibleDays,setFlexibleDays]=useState<0|1>(0)
  const [travelers,setTravelers]=useState(2)
  const [companion,setCompanion]=useState<NonNullable<Preferences['companion']>>('')
  const [budget,setBudget]=useState('20000')
  const [basis,setBasis]=useState<'group'|'person'>('group')
  const [pickup,setPickup]=useState('')
  const [date,setDate]=useState('')
  const [step,setStep]=useState(0)
  const [departureCities,setDepartureCities]=useState<string[]>([])
  const [share,setShare]=useState('')
  const [shareNotice,setShareNotice]=useState('')
  const stepRef=useRef<HTMLHeadingElement>(null)
  const [places,setPlaces]=useState<Destination[]>([])
  const [failed,setFailed]=useState(false)
  const [attempt,retry]=useState(0)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [plan,setPlan]=useState<Plan>()
  const heading=useRef<HTMLHeadingElement>(null)
  useEffect(()=>{
    const controller=new AbortController()
    const {signal}=controller
    setFailed(false)
    Promise.all([
      deadlineRead('/api/destinations?limit=24',{signal,cache:'no-store',credentials:'omit'},async r=>{if(!r.ok)throw Error();const data=await r.json();if(!Array.isArray(data.items))throw Error();return data}),
      deadlineRead('/api/packages?limit=1&view=cards',{signal,cache:'no-store',credentials:'omit'},async r=>{if(!r.ok)throw Error();const data=await r.json();if(!Array.isArray(data.items))throw Error();return data as CatalogPage & {departureCities?:string[]}})
    ]).then(([data,cards])=>{
      if(signal.aborted)return
      setPlaces(data.items)
      const cities=Array.isArray(cards.departureCities)?cards.departureCities.filter(x=>typeof x==='string'):[]
      setDepartureCities(cities)
      const query=new URLSearchParams(location.search)
      const selectedRegion=query.get('region')||'', selectedTheme=query.get('experience')||'', selectedDestination=query.get('destination')||'', selectedPickup=query.get('pickup')||''
      const validatedRegion=['Andhra Pradesh','Telangana','Karnataka','Kerala','Tamil Nadu'].includes(selectedRegion)?selectedRegion:''
      if(['Andhra Pradesh','Telangana','Karnataka','Kerala','Tamil Nadu'].includes(selectedRegion))setRegion(selectedRegion)
      if(['coast','nature','heritage','food'].includes(selectedTheme))setTheme(selectedTheme)
      if(data.items.some((item:Destination)=>item.slug===selectedDestination&&(!validatedRegion||item.region===validatedRegion)))setDestination(selectedDestination)
      if(cities.includes(selectedPickup))setPickup(selectedPickup)
      const style=query.get('tier');if(style==='Essential'||style==='Comfort'||style==='Luxury')setTier(style)
      if(query.get('flexibleDays')==='1')setFlexibleDays(1)
      const length=Number(query.get('days')), party=Number(query.get('travelers')), total=Number(query.get('budget')), selectedDate=query.get('date')||''
      if(Number.isInteger(length)&&length>=1&&length<=30)setDays(length)
      if(Number.isInteger(party)&&party>=1&&party<=12)setTravelers(party)
      const groupType=query.get('companion');if(groupType==='solo'&&party===1||groupType==='couple'&&party===2||((groupType==='family'||groupType==='friends')&&party>=2&&party<=12))setCompanion(groupType as NonNullable<Preferences['companion']>)
      if(Number.isInteger(total)&&total>0&&total<=999999999)setBudget(String(total))
      if(/^\d{4}-\d{2}-\d{2}$/.test(selectedDate)&&selectedDate>=indiaDate(1)&&selectedDate<=indiaDate(365))setDate(selectedDate)
    }).catch(()=>{if(!signal.aborted)setFailed(true)})
    return ()=>controller.abort()
  },[attempt])
  useEffect(()=>{if (plan) heading.current?.focus()},[plan])

  const totalBudget=Number(budget)*(basis==='person'?travelers:1)
  function stepValid(index:number){
    if(index===1&&(!Number.isInteger(days)||days<1||days>30||!Number.isInteger(travelers)||travelers<1||travelers>12||date&&(date<indiaDate(1)||date>indiaDate(365)))){setError('Choose 1 to 30 days, 1 to 12 travellers and a valid future date if needed.');return false}
    if(index===1&&((companion==='solo'&&travelers!==1)||(companion==='couple'&&travelers!==2)||((companion==='family'||companion==='friends')&&travelers<2))){setError('Choose a traveller count consistent with your group type.');return false}
    if(index===2&&(!Number.isSafeInteger(totalBudget)||totalBudget<1||totalBudget>999999999)){setError('Enter a valid whole-rupee budget for your group.');return false}
    setError('');return true
  }
  function goStep(index:number){setStep(index);setError('');setTimeout(()=>stepRef.current?.focus(),0)}
  async function search() {
    if(busy||!stepValid(1)||!stepValid(2))return
    const query=new URLSearchParams({destination,date,days:String(days),travelers:String(travelers),budget:String(totalBudget)})
    if(region)query.set('region',region)
    if(pickup)query.set('pickup',pickup)
    if(theme)query.set('experience',theme)
    if(companion)query.set('companion',companion)
    if(tier)query.set('tier',tier)
    if(flexibleDays)query.set('flexibleDays','1')
    setBusy(true);setError('');setPlan(undefined);setShare('');setShareNotice('')
    try {
      const response=await deadlineRead('/api/planner?'+query,{credentials:'omit',cache:'no-store'},async r=>({status:r.status,ok:r.ok,data:r.ok?await r.json():null}))
      if(!response.ok){setError(response.status===400?'Check your preferences and future date.':response.status===429?'Too many searches. Please wait one minute.':'Trip finder unavailable. Try again.');return}
      if(!response.data||!Array.isArray(response.data.matches))throw Error()
      setPlan(response.data)
      const url=new URL('/planner',location.origin);url.search=query.toString()
      history.replaceState(null,'',url.pathname+url.search)
      setShare(url.href)
    }catch{setError('Unable to load matches. Try again.')}
    finally{setBusy(false)}
  }
  async function copyShare(){
    try{await navigator.clipboard.writeText(share);setShareNotice('Trip finder link copied.')}
    catch{setShareNotice('Select and copy the link below.')}
  }
  const filtered=places.filter(p=>!region||p.region===region)
  const needsDestination=Boolean(region)
  const chooseRegion=(value:string)=>{setRegion(value);setDestination('')}
  const chooseTheme=(value:string)=>{setTheme(value)}
  const chooseCompanion=(value:NonNullable<Preferences['companion']>)=>{setCompanion(value);if(value==='solo')setTravelers(1);else if(value==='couple')setTravelers(2);else if(value&&travelers<2)setTravelers(2)}
  return <><Header/><main lang={locale} id="main-content" tabIndex={-1} className={styles.shell}>
    <div className={styles.breadcrumb}><a href="/">{tx("Home")}</a><span aria-hidden="true">/</span><span>{tx("Trip finder")}</span></div>
    <section className={styles.planningLead}><div><p className={styles.kicker}>{t("Curated package recommendations","రూపొందించిన ప్యాకేజీ సూచనలు")}</p><h1>{t("Trip Finder","ట్రిప్ ఫైండర్")}</h1><p>{t("Choose your interests, dates and budget. We match published South India packages to your preferences.","మీ ఆసక్తులు, తేదీలు, బడ్జెట్ ఎంచుకోండి. మీ ఎంపికలకు సరిపడే దక్షిణ భారత ప్యాకేజీలను చూపిస్తాం.")}</p>{locale==="te"&&<small className={styles.planningNote}>కేటలాగ్ పేర్లు, ప్రయాణ వివరాలు ప్రస్తుతం ఇంగ్లీష్‌లో ఉన్నాయి. ధరలు, సీట్లు డెమో అంచనాలు మాత్రమే.</small>}</div><div className={styles.planningActions}><span>{t("Prefer to design your own route?","మీ సొంత మార్గం రూపొందించాలనుకుంటున్నారా?")}</span><a className="ri-btn ri-btn-outline" href="/customize">{t("Customize a trip","సొంత ప్రయాణం రూపొందించండి")}</a></div></section>
    <form className={styles.finderForm} noValidate onChange={()=>{setPlan(undefined);setError('');setShare('')}} onSubmit={e=>{e.preventDefault();if(step<2){if(stepValid(step))goStep(step+1)}else void search()}}>
      <div className={styles.finderMain}>
        <ol className={styles.finderSteps} aria-label={tx("Trip finder steps")}>{['Destination','Dates & travellers','Budget'].map((item,i)=><li key={item}><button type="button" aria-current={step===i?'step':undefined} disabled={busy||i>step} onClick={()=>goStep(i)}><span>{i+1}</span>{tx(item)}</button></li>)}</ol>
        {step===0&&<section className={styles.step}><div className={styles.stepHeading}><span>01</span><div><h2 ref={stepRef} tabIndex={-1}>{tx("What kind of escape?")}</h2><p>{tx("Choose interests and optional regional preferences. You can keep destination open.")}</p></div></div>
          <fieldset disabled={busy} className={styles.themeGrid}><legend className="sr-only">{tx("Travel inspiration")}</legend>
            {themes.map(t=><label className={styles.themeOption} key={t.value}><input name="inspiration" type="radio" checked={theme===t.value} onChange={()=>chooseTheme(t.value)}/><span><strong>{tx(t.name)}</strong><small>{tx(t.hint)}</small></span></label>)}
          </fieldset>
          <div className={styles.fieldGrid}>
            <label>{tx("Region")}<select className={field} value={region} onChange={e=>chooseRegion(e.target.value)} disabled={busy}><option value="">{tx("All South India")}</option>{['Andhra Pradesh','Telangana','Karnataka','Kerala','Tamil Nadu'].map(r=><option key={r} value={r}>{tx(r)}</option>)}</select></label>
            <label>{tx("Destination")}<select name="destination" className={field} value={destination} onChange={e=>setDestination(e.target.value)} disabled={busy||failed}><option value="">{tx("Any matching destination")}</option>{filtered.map(place=><option key={place.slug} value={place.slug}>{place.place}</option>)}</select></label>
            <label className={styles.fullWidth}>{tx("Starting city")}<select className={field} value={pickup} onChange={e=>setPickup(e.target.value)} disabled={busy||failed}><option value="">{tx("Any published starting city")}</option>{departureCities.map(city=><option key={city}>{city}</option>)}</select><small>{tx("These are published route starts, not new pickup requests.")}</small></label>
          </div>
          {needsDestination&&!filtered.length&&!failed&&<p className={styles.muted}>{tx("No destination matches these selections.")} <button type="button" className={styles.textButton} onClick={()=>{chooseTheme('');chooseRegion('')}}>{tx("Clear inspiration and region")}</button></p>}
          {failed&&<p role="alert">{tx("Destination options unavailable.")} <button type="button" className={styles.textButton} onClick={()=>retry(n=>n+1)}>{tx("Retry options")}</button></p>}
        </section>}
        {step===1&&<section className={styles.step}><div className={styles.stepHeading}><span>02</span><div><h2 ref={stepRef} tabIndex={-1}>{tx("Set the pace")}</h2><p>{tx("Choose exact trip length or allow one day either side.")}</p></div></div>
          <div className={styles.fieldGrid}>
            <label>{tx("Trip length (days)")}<input className={field} name="days" type="number" min={1} max={30} value={days} onChange={e=>setDays(e.target.valueAsNumber||0)} required disabled={busy}/></label>
            <label>{tx("Duration flexibility")}<select className={field} value={flexibleDays} onChange={e=>setFlexibleDays(e.target.value==='1'?1:0)} disabled={busy}><option value={0}>{tx("Exact length")}</option><option value={1}>{tx("One day either side")}</option></select></label><label>{tx("Who is travelling?")}<select className={field} value={companion} onChange={e=>chooseCompanion(e.target.value as NonNullable<Preferences['companion']>)} disabled={busy}><option value="">{tx("No preference")}</option><option value="solo">{tx("Solo traveller")}</option><option value="couple">{tx("Two travellers / couple")}</option><option value="family">{tx("Family")}</option><option value="friends">{tx("Friends / group")}</option></select><small>{tx("Group type helps set traveller count; it does not certify suitability, child policies or accessibility.")}</small></label><label>{tx("Travellers")}<input name="travelers" className={field} type="number" min={companion==='family'||companion==='friends'?2:1} max={12} value={travelers} onChange={e=>setTravelers(e.target.valueAsNumber||0)} required disabled={busy||companion==='solo'||companion==='couple'}/></label>
            <label>{tx("Travel style")}<select className={field} value={tier} disabled={busy} onChange={e=>setTier(e.target.value as TourTier|'')}><option value="">{tx("Lowest published package estimate")}</option><option value="Essential">{t("Essential • shared transport, fixed schedule","Essential • ఉమ్మడి వాహనం, నిర్ణీత సమయం")}</option><option value="Comfort">{t("Comfort • private vehicle, upgraded stays","Comfort • ప్రైవేట్ వాహనం, మెరుగైన వసతి")}</option><option value="Luxury">{t("Luxury • premium private, flexible pacing","Luxury • ప్రీమియం ప్రైవేట్ వాహనం, సమయ వెసులుబాటు")}</option></select><small>{tx("Selected tier prices are matched; door transfers require separate quote.")}</small></label><label className={styles.fullWidth}>{tx("Departure date in India")} <small>{tx("(optional)")}</small><input type="date" name="date" className={field} value={date} onChange={e=>setDate(e.target.value)} min={indiaDate(1)} max={indiaDate(365)} disabled={busy}/></label>
          </div>
          {companion==='solo'&&<p className={styles.muted}>{tx("Solo estimates use published per-person rates; single-room supplements are not quoted.")} <a href="/group-departures">{tx("Explore shared trips for solo travellers")}</a></p>}<p className={styles.muted}>{tx("If you select a date, only fictional departures with enough demo seats match. No date means seats are not checked.")}</p>
        </section>}
        {step===2&&<section className={styles.step}><div className={styles.stepHeading}><span>03</span><div><h2 ref={stepRef} tabIndex={-1}>{tx("Make the budget yours")}</h2><p>{tx("Choose your package budget per person or for the whole group.")}</p></div></div>
          <div className={styles.filtersBudget}><button type="button" aria-pressed={basis==='group'} onClick={()=>{if(basis==='person')setBudget(String(totalBudget));setBasis('group');setPlan(undefined);setShare('')}}>{tx("Total group")}</button><button type="button" aria-pressed={basis==='person'} onClick={()=>{if(basis==='group'&&travelers>0)setBudget(String(Math.floor(totalBudget/travelers)));setBasis('person');setPlan(undefined);setShare('')}}>{tx("Per person")}</button></div>
          <label>{tx(basis==='group'?'Total group budget (INR)':'Per person budget (INR)')}<input className={field} name="budget" type="number" min={1} max={999999999} required value={budget} onChange={e=>setBudget(e.target.value)} disabled={busy}/></label>
          <div className={styles.quickAmounts}>{(basis==='group'?[10000,20000,35000,50000]:[5000,10000,15000,25000]).map(v=><button key={v} type="button" onClick={()=>{setBudget(String(v));setPlan(undefined);setError('');setShare('')}} aria-pressed={budget===String(v)} disabled={busy}>{money(v)}</button>)}</div>
        </section>}
        <div className={styles.finderActions}>{step>0&&<button className="ri-btn ri-btn-outline" type="button" disabled={busy} onClick={()=>goStep(step-1)}>{tx("Back")} ←</button>}<button className="ri-btn ri-btn-primary" type="submit" disabled={busy}>{step<2?t('Continue →','కొనసాగించండి →'):busy?'Finding journeys…':t('Find my journeys →','నా ప్రయాణాలను వెతకండి →')}</button></div>
      </div>
      <aside className={styles.aside}><p className={styles.kicker}>{tx("YOUR TRIP BRIEF")}</p><h2>{t("Your search criteria","మీ శోధన ఎంపికలు")}</h2><dl><div><dt>{tx("Destination")}</dt><dd>{places.find(p=>p.slug===destination)?.place||tx('Any matching destination')}</dd></div><div><dt>{tx("Region")}</dt><dd>{region?tx(region):tx('All South India')}</dd></div><div><dt>{tx("Starting city")}</dt><dd>{pickup||tx('Any published start')}</dd></div><div><dt>{tx("Length")}</dt><dd>{days||'—'} {tx(days===1?'day':'days')}</dd></div><div><dt>{tx("Group")}</dt><dd>{travelers||'—'} {tx(travelers===1?'traveller':'travellers')}</dd></div>{companion&&<div><dt>{tx("Who is travelling?")}</dt><dd>{tx(companion==='solo'?'Solo traveller':companion==='couple'?'Two travellers / couple':companion==='family'?'Family':'Friends / group')}</dd></div>}<div><dt>{tx("Total budget")}</dt><dd>{totalBudget>0?money(totalBudget):'—'}</dd></div></dl><div className={styles.summaryPrice}><small>{tx("Budget per traveller")}</small><strong>{totalBudget>0&&travelers>0?money(Math.floor(totalBudget/travelers)):'—'}</strong></div><p>{tx("Matches come from our demo catalogue, up to three, lowest total price first. Estimates cover the package only.")}</p></aside>
    </form>
    {busy&&<p className={styles.status} role="status">Searching the demo catalogue for eligible packages…</p>}
    {error&&<p className={styles.status} role="alert">{tx(error)}</p>}
    {plan&&<section className={styles.resultSection}>
      <div className={styles.resultHeading}><div><p className={styles.kicker}>{tx("YOUR MATCHES")}</p><h2 ref={heading} tabIndex={-1}>{plan.matches.length?plan.matches.length+' '+t('journeys for your brief','సరిపడే ప్రయాణాలు'):tx('No matches this time')}</h2></div><span>{plan.preferences.days} days{plan.preferences.flexibleDays?' ±1':''} · {plan.preferences.travelers} travellers · up to {money(plan.preferences.budget)}</span></div>
      {!plan.matches.length&&!plan.alternatives?.length&&<div className={styles.emptyState}><h3>{tx("A different route might fit better.")}</h3><p>{tx("Try adjusting your exact trip length or group budget, clear the selected destination, or leave the optional date blank.")}</p><div className={styles.actionRow}><a className="ri-btn ri-btn-primary" href="/packages">{tx("Browse all tours")}</a><a className="ri-btn ri-btn-outline" href="/customize">{tx("Create my own route")}</a></div></div>}
      {!plan.matches.length&&!!plan.alternatives?.length&&<section aria-labelledby="near-matches" className={styles.emptyState}>
        <h3 id="near-matches">{t('Close alternatives, not exact matches','దగ్గరగా సరిపోయే ఎంపికలు, ఖచ్చితమైన సరిపోలికలు కావు')}</h3>
        <p>{t('Each published tour changes only one preference. Your original trip brief remains unchanged.','ప్రతి ప్రచురిత పర్యటన ఒక ప్రాధాన్యత మాత్రమే మారుస్తుంది. మీ అసలు ప్రయాణ ఎంపికలు మారవు.')}</p>
        <div className={styles.resultGrid}>{plan.alternatives.map(tour=><article className={styles.tripCard} key={tour.slug}>
          {tour.region&&<div className={styles.cardPhoto}><TravelPhoto region={tour.region} destination={tour.destination} imageKey={tour.image_key}/><span>{tour.days} {tx('days')}</span></div>}
          <div className={styles.cardBody}>
            <p className={styles.kicker}>{tour.region||tour.place}</p><h4 lang="en" className="text-xl font-semibold">{tour.title}</h4>
            <p className={styles.muted}>{t('Start:','ప్రారంభం:')} <span lang="en">{tour.pickup}</span>{tour.tier?' · '+tour.tier:''}</p>
            {tour.route_stops?.length?<p className={styles.muted} lang="en">{tour.route_stops.join(' → ')}</p>:null}
            <div className={styles.matchReasons}><strong>{t('One change needed','ఒక మార్పు అవసరం')}</strong><p>
              {tour.relaxed==='budget'?<>{t('Increase group budget by','సమూహ బడ్జెట్ పెంచాల్సిన మొత్తం')} <strong>{money(tour.budgetOver)}</strong> · {money(plan.preferences.budget)} → {money(tour.total)}</>:tour.relaxed==='duration'?<>{t('Choose a different trip length','వేరే ప్రయాణ వ్యవధిని ఎంచుకోండి')}: {plan.preferences.days}{plan.preferences.flexibleDays?' ±1':''} → <strong>{tour.days} {tx('days')}</strong></>:<>{t('Same selected experience, different region','అదే ఎంచుకున్న అనుభవం, వేరే ప్రాంతం')}: {tx(plan.preferences.region||'')} → <strong>{tx(tour.region||'')}</strong></>}
            </p></div>
            <div className={styles.resultPrice}><small>{tx('Estimated package total')} · {plan.preferences.travelers} {tx(plan.preferences.travelers===1?'traveller':'travellers')}</small><strong>{money(tour.total)}</strong><span>{money(tour.price)} {tx('/ person')}</span></div>
            <p className={styles.muted}>{tour.departureDate?t('Enough demo seats checked on '+tour.departureDate+'; not reserved.',' '+tour.departureDate+' తేదీకి సరిపడా నమూనా సీట్లు పరిశీలించాం; రిజర్వ్ చేయలేదు.'):tx('Dates and seats not checked.')}</p>
            <details><summary>{tx("What's excluded")}</summary><p lang="en">{tour.exclusions}</p></details>
            <a className="ri-btn ri-btn-primary w-full" href={'/packages/'+tour.slug+'?tier='+(tour.tier||'Essential')+'&travelers='+plan.preferences.travelers+(tour.departure_id?'&departure='+tour.departure_id+'#departures':'')}>{t('View alternative tour','ప్రత్యామ్నాయ పర్యటన చూడండి')} →</a>
          </div></article>)}</div>
      </section>}
            <div className={styles.resultTools}><button type="button" className="ri-btn ri-btn-outline" onClick={()=>{goStep(0);document.querySelector('form')?.scrollIntoView({block:'start',behavior:preferredScrollBehavior()})}}>{tx("Edit preferences")}</button>{share&&<><button className="ri-btn ri-btn-outline" onClick={copyShare}>{tx("Copy trip finder link")}</button><input aria-label={tx("Share link for these public preferences")} readOnly value={share} className={styles.shareField} onClick={e=>e.currentTarget.select()}/></>}<span role="status">{tx(shareNotice)}</span></div>
      <div className={styles.resultGrid}>{plan.matches.map(tour=>{
        const place=places.find(p=>p.slug===tour.destination)
        const matchRegion=tour.region||(['Andhra Pradesh','Telangana','Karnataka','Kerala','Tamil Nadu'] as const).find(r=>r===place?.region)
        return <article key={tour.slug} className={styles.tripCard}>
          {matchRegion&&<div className={styles.cardPhoto}><TravelPhoto region={matchRegion} destination={tour.destination} imageKey={tour.slug==='canal-stay'?'kerala-hero':tour.image_key}/><span>{tour.days} {tx("days")}</span></div>}
          <div className={styles.cardBody}><p className={styles.kicker}>{place?.region||tour.place}</p><div className="ri-wishlist-card-heading"><h3 lang="en"><a href={'/packages/'+tour.slug+'?tier='+(tour.tier||'Essential')+'&travelers='+plan.preferences.travelers+(tour.departure_id?'&departure='+tour.departure_id+'#departures':'')}>{tour.title}</a></h3><span lang="en"><WishlistHeart tour={tour} inline/></span></div><p className={styles.muted}>{t("Start:","ప్రారంభం:")} <span lang="en">{tour.pickup}</span></p>{tour.tier&&<p lang="en" className={styles.muted}><strong>{tour.tier}</strong> · {tour.stay} · {tour.meals} · {tour.transport}</p>}{tour.route_stops?.length?<p lang="en" className={styles.muted}>{tour.route_stops.join(' → ')}</p>:null}<div className={styles.matchReasons}><strong>{tx("Why this matches")}</strong><ul><li>{plan.preferences.flexibleDays?t(tour.days+' days within your flexible duration',tour.days+' రోజులు మీ వ్యవధి వెసులుబాటులో ఉన్నాయి'):t('Exactly '+plan.preferences.days+' days','ఖచ్చితంగా '+plan.preferences.days+' రోజులు')}</li>{tour.tier&&<li>{t("Matches your "+tour.tier+" travel style",tour.tier+" ప్రయాణ శైలికి సరిపోతుంది")}</li>}<li>{tx("Within your total package budget")}</li>{plan.preferences.pickup&&<li>{tx("Starts in your selected city")}</li>}{plan.preferences.region&&<li>{tx("Matches your region")}</li>}{plan.preferences.experience&&<li>{tx("Published itinerary matches your chosen theme")}</li>}{plan.preferences.date&&<li>{tx("Enough demo seats at search time")}</li>}</ul></div><div className={styles.resultPrice}><small>{tx("Estimated package total")} • {plan.preferences.travelers} {tx(plan.preferences.travelers===1?'traveller':'travellers')}</small><strong>{money(tour.total)}</strong><span>{money(tour.price)} {tx("/ person")} • {money(plan.preferences.budget-tour.total)} {tx("under budget")}</span></div><p className={styles.muted}>{plan.preferences.date?t('Demo seats matched on '+plan.preferences.date+' (not reserved).',plan.preferences.date+' తేదీకి డెమో సీట్లు సరిపడ్డాయి (రిజర్వ్ కాలేదు).'):tx('Dates and seats not checked.')}</p><details><summary>{tx("What's excluded")}</summary><p lang="en">{tour.exclusions}</p></details><a className="ri-btn ri-btn-primary w-full" href={'/packages/'+tour.slug+'?tier='+(tour.tier||'Essential')+'&travelers='+plan.preferences.travelers+(tour.departure_id?'&departure='+tour.departure_id+'#departures':'')}>{tx("View tour & tiers")} →</a></div>
        </article>
      })}</div>
      <p className={styles.muted}>{tx("Indicative package prices only. Taxes, travel to the pickup location and listed extras are excluded. Comfort/Luxury door transfers require a separate origin-based quote. There are no real reservations or payments.")}</p>
    </section>}

  </main></>
}