'use client'
import {useLocale} from '@/lib/locale'
import {privateText} from './privateLocale'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Header } from '@/components/Header'
import {AccountSectionNav} from '@/components/AccountSectionNav'
import {readCustomerSession} from '@/lib/customerSessionRead'
import { rememberGuestHandoff, restoreGuestHandoff, clearGuestHandoff, PUBLIC_TRIP_STOPS } from '@/lib/guestPlanHandoff'
import type {TourTier,TierOffer,MealChoice,Tour} from '../../../../contracts/catalog'
import type { PlanInput, Trip, CustomPreferences } from '../../../../contracts/trips'
import { money } from './tours'
import {packageMealChoice,packageMealExtra,packageMealPrice} from './packagePricing'
import './trip-builder.css'
import planningStyles from '../app/journey-tools.module.css'
import { builderEstimate, doorEstimate } from './builderEstimate'
import {cleanCustomPreferences,customPreferenceError,defaultCustomPreferences,doorRequested,tripDayDate} from './customPreferences'
import {CustomArrangementSummary,CustomServicePreferences} from './CustomServicePreferences'
import { servicePlanPreference } from '@/lib/servicePlanPreference'
import {CustomItinerary,DayPlanSummary} from './DayPlanEditor'
import dynamic from 'next/dynamic'
import {initialDayPlan,itineraryError,normalizeDayPlan,tripPlanFitsRequest,type DayPlan} from './customItinerary'
import {parseCustomSource,publishedPackageBaseline,unchangedBaselineSignature,canRestoreBaseline,type PackageBaseline} from './customPackageBaseline'

const ShareCustomDraft=dynamic(()=>import('./SharePlanningSummary').then(module=>module.ShareCustomDraft),{ssr:false,loading:()=> <button type='button' disabled className='ri-btn ri-btn-outline'>Share plan summary</button>})
const endpoint = '/api/auth/trips'
const field = 'mt-1 block w-full min-w-0 rounded-lg border border-ink/25 bg-white p-3'
const button = 'ri-btn ri-btn-primary'
const options = {
  stay:['Hotel','Homestay','Lodge'],
  meals:['Vegetarian','Vegan','Non-vegetarian'],
  transport:['Shared','Private','Self-arranged'],
}

function signIn() {
  location.replace('/login?returnTo='+encodeURIComponent(location.pathname+location.search))
}

function TripSummary({trip,busy,remove}:{trip:Trip,busy:boolean,remove:()=>void}) {
 const {locale,t}=useLocale();const tx=(english:string)=>privateText(locale,english)
  return <article lang={locale} className="border-t border-ink/20 py-6">
    <h2 className="text-xl font-semibold wrap-anywhere">{!trip.slug&&trip.custom_stops?.length?trip.custom_stops.join(" → "):trip.destination} · {trip.date} IST</h2>
    {trip.tier&&<p className="ri-eyebrow">{trip.tier} tier</p>}{trip.slug && (trip.archived?<strong>{trip.title}</strong>:<a className="text-brand underline" href={'/packages/'+trip.slug}>{trip.title}</a>)}{trip.archived&&<div className="ri-panel my-3"><strong>This package is retired. Your saved plan remains private and read-only.</strong><p>{trip.archived_plan?.route_stops?.join(' → ')}</p><p>{trip.archived_plan?.days} days · historical plan, not current inventory.</p><details><summary>Original daily itinerary</summary><ol>{trip.archived_plan?.itinerary?.map(day=><li key={day.day}>Day {day.day}: {day.title}</li>)}</ol></details></div>}
    <p className="my-2">{tx("Travelers:")} {trip.travelers}{trip.tier?(' · Fixed '+trip.tier+' inclusions'):(' · Stay: '+trip.stay+' · Meals: '+trip.meals+' · Transport: '+trip.transport)}</p>
    {trip.tier&&trip.meal_option&&<p className="text-sm text-muted">{trip.meal_option==='included'?t('Breakfast, lunch and dinner allowance included','అల్పాహారం, మధ్యాహ్నం మరియు రాత్రి భోజన అంచనా ఉంది'):t('Meals self-arranged; excluded from estimate','భోజనం మీ ఏర్పాటు; అంచనాలో లేదు')}</p>}
    {!trip.slug&&trip.custom_itinerary&&<DayPlanSummary plan={trip.custom_itinerary} date={trip.date}/>}
    {trip.notes && <p className="mb-3 whitespace-pre-wrap wrap-anywhere">{trip.notes}</p>}
    {trip.start_mode==='door'&&<div className="ri-panel my-3"><p className="font-semibold">Door-to-door request pending · {trip.origin_city}</p>{trip.transfer_estimate?<p>{tx("Additional group transfer allowance")} {money(trip.transfer_estimate.low)}–{money(trip.transfer_estimate.high)}, approximately {trip.transfer_estimate.hoursLow}–{trip.transfer_estimate.hoursHigh} hours each way. Combined package + transfer estimate {money((trip.estimate||0)+trip.transfer_estimate.low)}–{money((trip.estimate||0)+trip.transfer_estimate.high)}.</p>:<p>{tx("Route distance and transfer cost/time require a quote. Package price is separate.")}</p>}<p className="text-sm text-muted">{tx("Planning range uses your selected distance band, not actual map distance or provider quote. No real pickup arranged; instant checkout disabled until confirmed quote.")}</p></div>}{!trip.slug&&trip.custom_days&&<CustomArrangementSummary value={trip.custom_preferences??defaultCustomPreferences} services={trip.custom_services??["stay","meals","transport"]} transport={trip.transport} days={trip.custom_days} travelers={trip.travelers} estimate={trip.custom_estimate}/>}{trip.custom_estimate&&<div className="ri-panel my-3"><p className="font-semibold">{tx("Planning estimate for")} {trip.travelers}: {trip.custom_estimate.high===0?(trip.custom_services?.length===0?'Itinerary only, no services selected':'No paid allowance for selected services'):money(trip.custom_estimate.low)+'–'+money(trip.custom_estimate.high)}</p><dl className="text-sm grid gap-2 my-2">{Object.entries(trip.custom_estimate.breakdown).map(([name,value])=><div className="flex justify-between" key={name}><dt>{name}</dt><dd>{value?money(value):trip.custom_services?.includes(name as "stay"|"meals"|"transport"|"activities")?t("No paid allowance","చెల్లించాల్సిన అంచనా లేదు"):t("Not included","చేర్చలేదు")}</dd></div>)}</dl><p className="text-muted text-sm">{tx("Route:")} {trip.custom_stops?.join(' → ')} · {trip.custom_days} days. Not an operator quote. Excludes tickets, travel to pickup, taxes; self-arranged transport excluded.</p></div>}{trip.estimate !== null && trip.price !== null ? <>
      <p className="font-semibold">{tx("Demo estimate:")} {money(trip.price)} × {trip.travelers} = {money(trip.estimate)} INR</p>
      <p className="text-sm text-muted">{tx("Current package price only. Excludes taxes, travel to pickup, extras and preference changes.")}</p>
    </> : !trip.custom_estimate&&<p>{tx("No estimate available without a specified route.")}</p>}
    <div className="mt-4 flex flex-wrap gap-6">
      {trip.slug && !trip.archived && !trip.meal_option && trip.start_mode!=='door'&&trip.date > new Date(Date.now()+330*60000).toISOString().slice(0,10) &&
        <a className="font-semibold text-brand underline" href={'/checkout?draft='+trip.id}>{tx("Review demo checkout")}</a>}
      {!trip.archived&&<a className="font-semibold text-brand underline" href={'/customize?id='+trip.id}>{tx("Edit draft")}</a>}
      {!trip.slug&&<ShareCustomDraft trip={trip}/>}
      <button className="cursor-pointer underline" disabled={busy} onClick={()=>{
        if (window.confirm(t('Permanently delete this trip draft? This cannot be undone.','ఈ ప్రయాణ డ్రాఫ్ట్‌ను శాశ్వతంగా తొలగించాలా? తిరిగి పొందలేరు.'))) remove()
      }}>{tx("Delete draft")}</button>
    </div>
  </article>
}

export function TripPlanner({editing=false,children}:{editing?:boolean;children?:ReactNode}) {
 const {locale,t}=useLocale();const tx=(english:string)=>privateText(locale,english)
  const [trips,setTrips] = useState<Trip[]>()
  const [guest,setGuest] = useState(false)
  const [serviceHint,setServiceHint] = useState('')
  const [baseline,setBaseline]=useState<PackageBaseline|null>(null),[baselineError,setBaselineError]=useState(false)
  const baselineRef=useRef<PackageBaseline|null>(null)
  const [source,setSource] = useState({slug: null as string|null,title:'',destination:'',tier:null as TourTier|null,offer:null as TierOffer|null})
  const [packageDays,setPackageDays]=useState(0)
  const [meal,setMeal]=useState<MealChoice>('self-arranged')
  const [services,setServices]=useState<('stay'|'meals'|'transport'|'activities')[]>(['stay','meals','transport'])
  const mode=source.tier==='Comfort'||source.tier==='Luxury'?'door':'meetup'
  const [origin,setOrigin]=useState('')
  const [band,setBand]=useState<'local'|'regional'|'intercity'|'long'|'unknown'>('unknown')
  const [stops,setStops]=useState<string[]>([''])
  const [customDays,setCustomDays]=useState(3)
  const [dayPlan,setDayPlan]=useState<DayPlan[]|null>(null)
  const [step,setStep]=useState(0)
  const [date,setDate]=useState('')
  const [travelers,setTravelers]=useState(2)
  const [preferences,setPreferences]=useState({stay:'Flexible',meals:'Flexible',transport:'Flexible'})
  const [customPrefs,setCustomPrefs]=useState<CustomPreferences>(defaultCustomPreferences)
  const [notes,setNotes]=useState('')
  const [stepError,setStepError]=useState('')
  const stepHeading=useRef<HTMLHeadingElement>(null)
  const initialStep=useRef(true)
  useEffect(()=>{if(initialStep.current){initialStep.current=false;return}stepHeading.current?.focus({preventScroll:true});stepHeading.current?.scrollIntoView({block:'start'})},[step])
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  const [retry,setRetry] = useState(0)
  const [notice,setNotice] = useState('')
  const current = editing ? trips?.[0] : undefined

  useEffect(()=>{
    const controller = new AbortController()
    const {signal} = controller
    async function load() {
      setError('');setBaselineError(false);baselineRef.current=null;setBaseline(null)
      try {
        const params = new URLSearchParams(location.search)
        const id = editing && params.get('id')
        const slug = editing && !id && params.get('package')
        if(slug){const date=params.get('date')||'';const people=Number(params.get('travelers')||2);if(/^\d{4}-\d{2}-\d{2}$/.test(date))setDate(date);if(Number.isInteger(people)&&people>=1&&people<=12)setTravelers(people)}
        const custom=editing?parseCustomSource(params):null
        if(custom===false){setBaselineError(true);throw Error('invalid source')}
        const from=custom?custom.slug:null
        const service = editing && !id && !slug && !from && params.get('service')
        const response = editing&&!id?await readCustomerSession():await fetch(endpoint+(id?'?id='+encodeURIComponent(id):''),{signal,cache:'no-store'})
        if(signal.aborted)return
        if(response.status===401&&id)return signIn()
        if(response.status===401)setGuest(true);else if(response.ok)setGuest(false)
        if (!response.ok&&response.status!==401) throw new Error()
        const data:Trip[] = response.status===401||editing&&!id ? [] : await response.json()
        if (slug || from) {
          if (!/^[a-z0-9-]{1,80}$/.test(String(slug||from))) throw new Error()
          const pkg = await fetch('/api/packages/'+(slug||from),{signal,cache:'no-store'})
          if (!pkg.ok){if(from)setBaselineError(true);throw new Error()}
          const tour:Tour = await pkg.json()
          const requested=params.get('tier'); const tier=(slug&&['Essential','Comfort','Luxury'].includes(requested||'')&&tour.tiers?.[requested as TourTier])?requested as TourTier:null;
          if(from&&custom){
            const loaded=publishedPackageBaseline(tour,from)
            if(!loaded){setBaselineError(true);throw Error('invalid published route')}
            baselineRef.current=loaded;setBaseline(loaded);setStops(loaded.stops);setCustomDays(loaded.days);setDayPlan(loaded.itinerary);setTravelers(custom.travelers)
            setSource({slug:null,title:'',destination:'',tier:null,offer:null})
          }else {setPackageDays(tour.days);setMeal(packageMealChoice(tier,params.get('meal'))??'self-arranged');setSource({slug:slug||null,title:tour.title,destination:from?(tour.route_stops?.join(' → ')||tour.place).slice(0,100):tour.place,tier,offer:tier?tour.tiers?.[tier]??null:null})}
        } else if(service){
          if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(service)||service.length>80)throw Error()
          const serviceResponse=await fetch('/api/services/'+service,{signal,cache:'no-store'})
          if(serviceResponse.ok){
            const selection=servicePlanPreference(await serviceResponse.json())
            if(selection&&selection.slug===service){setStops([selection.stop]);setServices([selection.category]);setServiceHint(selection.label)}
            else setNotice('This service could not be prefilled. You can still create a custom route.')
          }else setNotice('This service is not currently available in the catalogue. You can still create a custom route.')
        } else if (editing && data[0]) {
          const trip = data[0]
          setDate(trip.date);setTravelers(trip.travelers);setPreferences({stay:trip.stay,meals:trip.meals,transport:trip.transport});setNotes(trip.notes||'')
          if(trip.custom_services!=null)setServices(trip.custom_services)
          setCustomPrefs(trip.custom_preferences??defaultCustomPreferences)
          if(trip.start_mode==='door'&&trip.tier!=='Essential'){setOrigin(trip.origin_city||'');setBand(trip.transfer_band||'unknown')}
          if(trip.custom_stops?.length)setStops(trip.custom_stops);if(trip.custom_days)setCustomDays(trip.custom_days);setDayPlan(!trip.slug?trip.custom_itinerary??null:null)
          let offer:TierOffer|null=null
          if(trip.archived){location.replace("/trips");return}
          if(trip.slug&&trip.tier){
            const pkg=await fetch('/api/packages/'+encodeURIComponent(trip.slug),{signal,cache:'no-store'})
            if(pkg.ok){const tour:Tour=await pkg.json();setPackageDays(tour.days);offer=tour.tiers?.[trip.tier]??null}
          }
          setMeal(packageMealChoice(trip.tier??null,trip.meal_option)??'self-arranged')
          setSource({slug:trip.slug,title:trip.title || '',destination:trip.destination,tier:trip.tier??null,offer})
        }
        if(editing&&!id&&response.ok){
          const handoff=restoreGuestHandoff(location.pathname+location.search)
          if(handoff){
            if(!handoff.slug)setSource({slug:null,title:'',destination:'',tier:null,offer:null})
            setMeal(packageMealChoice(handoff.tier??null,handoff.meal_option)??'self-arranged');setDate(handoff.date);setTravelers(handoff.travelers);setPreferences({stay:handoff.stay,meals:handoff.meals,transport:handoff.transport})
            if(handoff.custom_stops?.length)setStops(handoff.custom_stops)
            if(handoff.custom_days)setCustomDays(handoff.custom_days)
            if(handoff.custom_services!=null)setServices(handoff.custom_services)
            setCustomPrefs(handoff.custom_preferences??defaultCustomPreferences)
            if(handoff.transfer_band)setBand(handoff.transfer_band)
            const restoredBaseline=canRestoreBaseline(baselineRef.current,handoff.baselineSignature,handoff.custom_stops,handoff.custom_days)
            if(restoredBaseline)setDayPlan(baselineRef.current!.itinerary)
            else if(handoff.dayPlanOmitted&&!handoff.slug)setDayPlan(initialDayPlan(handoff.custom_days??3,handoff.custom_stops??[]))
            else if(from&&!handoff.slug)setDayPlan(null)
            setStep(handoff.custom_stops?.some(s=>!s)?0:handoff.dayPlanOmitted&&!restoredBaseline||handoff.custom_preferences&&doorRequested(handoff.custom_preferences)||handoff.tier&&handoff.tier!=='Essential'?1:2)
            setNotice(restoredBaseline?'Your public package baseline and route choices were restored. Review your plan and re-enter any private notes before saving.':handoff.dayPlanOmitted?'Your public route choices were restored. For privacy, the day-by-day plan was not saved across sign-in. Re-enter your attractions and review the day stops, private locations and notes before saving.':handoff.needsReview?'Your public route choices were restored. Please re-enter any private starting location, custom stop or notes before saving.':'Your trip choices are restored. Review and save when ready.')
            clearGuestHandoff()
          }
        }
        if (!signal.aborted) setTrips(data)
      } catch { if (!signal.aborted){if(editing&&new URLSearchParams(location.search).has('from'))setBaselineError(true);setError('The draft, package or planning service is unavailable.')} }
    }
    void load()
    return ()=>controller.abort()
  },[editing,retry])

  async function write(id:string|undefined,plan?:PlanInput) {
    if (busy) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const response = await fetch(endpoint+(id?'?id='+encodeURIComponent(id):''),{
        method:'POST',headers:{'Content-Type':'application/json','X-Travel-Request':'1'},
        body:JSON.stringify({action:plan ? id?'update':'create' : 'delete',plan}),
      })
      if(response.status===401){if(plan&&!id)rememberGuestHandoff(plan,location.pathname+location.search,unchangedBaselineSignature(baselineRef.current,stops,customDays,dayPlan));return signIn()}
      if (!response.ok) {
        setError(response.status===400 ? 'Check your destination, future date and preferences.' :
          response.status===404 ? 'Draft or package unavailable. Try a custom destination.' : 'Could not update your trips. Please retry.')
        return
      }
      if (plan) { location.replace('/trips'); return }
      setTrips(items=>items?.filter(t=>t.id!==id))
      setNotice('Draft deleted.')
    } catch { setError('Update could not be confirmed. Check My trips before retrying.') }
    finally { setBusy(false) }
  }

  const today = new Date(Date.now()+330*60000).toISOString().slice(0,10)
  const destination=source.slug?source.destination:stops.map(s=>s.trim()).filter(Boolean).join(' → ').slice(0,100)
  const activeCustomPrefs=cleanCustomPreferences(customPrefs,services,preferences.transport,customDays)
  const estimate=builderEstimate({days:customDays,travelers,services,stay:preferences.stay,transport:preferences.transport,preferences:activeCustomPrefs})
  const privateEstimate=doorEstimate(travelers,band)
  const selectedMeal=packageMealChoice(source.tier,meal)
  const unit=source.tier&&selectedMeal&&source.offer?packageMealPrice(source.offer,source.tier,selectedMeal,packageDays):current?.price??null
  const packageTotal=unit!==null&&Number.isInteger(travelers)&&travelers>=1&&travelers<=12?unit*travelers:null
  const steps=source.slug?['Dates & guests','Travel details','Review & save']:['Route & dates','Choose services','Review & save']
  const serviceCards=[
    {key:'stay',title:'Accommodation',desc:'Room allowance for each overnight stay',icon:'⌂'},
    {key:'meals',title:'Meals',desc:'Daily meal allowance for your travelers',icon:'◉'},
    {key:'transport',title:'Transport',desc:'Road travel for the planned days',icon:'↗'},
    {key:'activities',title:'Experiences',desc:'Allowance for listed activities',icon:'✳'},
  ] as const
  function validStep(index:number){
    if(index===0){
      if(!source.slug&&(!stops.length||stops.some(s=>!s.trim())||!Number.isInteger(customDays)||customDays<1||customDays>14)){setStepError('Add each stop and choose a trip length from 1 to 14 days.');return false}
      if(!destination||!/^\d{4}-\d{2}-\d{2}$/.test(date)||date<=today||!Number.isInteger(travelers)||travelers<1||travelers>12){setStepError('Choose a future start date and between 1 and 12 travelers.');return false}
    }
    if(index===1&&!source.slug){const issue=itineraryError(dayPlan,customDays,stops)||customPreferenceError(customPrefs,customDays,travelers,services,preferences.transport);if(issue){setStepError(issue);return false}}
    if(index===1&&source.slug&&mode==='door'&&source.tier!=='Essential'&&!origin.trim()){setStepError('Enter your starting city or locality for a separate transfer estimate.');return false}
    setStepError('');return true
  }
  function next(){if(validStep(step)){setStep(x=>Math.min(2,x+1));setStepError('')}}
  function submit(){
    if(!validStep(0)){setStep(0);return}
    if(!validStep(1)){setStep(1);return}
    const plan:PlanInput={destination,slug:source.slug,tier:source.tier,meal_option:selectedMeal,date,travelers,
      stay:source.tier||!source.slug&&!services.includes('stay')?'Flexible':preferences.stay,
      meals:source.tier||!source.slug&&!services.includes('meals')?'Flexible':preferences.meals,
      transport:source.tier||!source.slug&&!services.includes('transport')?'Flexible':preferences.transport,
      notes:notes.trim(),custom_days:source.slug?null:customDays,custom_stops:source.slug?[]:stops.map(s=>s.trim()),
      start_mode:source.slug?(source.tier==='Essential'?'meetup':mode):null,
      origin_city:source.slug&&source.tier!=='Essential'&&mode==='door'?origin.trim():null,
      transfer_band:source.slug&&source.tier!=='Essential'&&mode==='door'?band:null,custom_services:source.slug?null:services,custom_itinerary:source.slug?null:normalizeDayPlan(dayPlan),custom_preferences:source.slug?null:activeCustomPrefs}
    if(!tripPlanFitsRequest(plan,current?'update':'create')){setStepError('This draft is too long to save. Shorten your notes or day-by-day attraction entries and try again.');return}
    if(guest){if(!rememberGuestHandoff(plan,location.pathname+location.search,unchangedBaselineSignature(baselineRef.current,stops,customDays,dayPlan))){setStepError('Your browser could not retain this draft. Try again, or sign in without restoring this draft from the link below.');return}return signIn()}
    void write(current?.id,plan)
  }
  function moveStop(index:number,delta:number){setStops(old=>{const list=[...old];const target=index+delta;if(target<0||target>=list.length)return old;[list[index],list[target]]=[list[target],list[index]];return list})}
  function switchCustom(){setDayPlan(null);setMeal('self-arranged');setPackageDays(0);setSource({...source,slug:null,tier:null,offer:null});setStops(old=>old.some(s=>s.trim())?old:[source.destination||'']);setStep(0);setStepError('')}
  return <><Header/><main lang={locale} id="main-content" tabIndex={-1} className="ri-builder ri-shell py-8">{!editing&&<AccountSectionNav/>}
    <nav aria-label={t("Breadcrumb","మీరు ఉన్న చోటు")} className="ri-builder-crumb"><a href="/">{tx("Home")}</a> / {editing?<><a href="/trips">{tx("My trips")}</a> / {t("Customize trip","ప్రయాణాన్ని రూపొందించండి")}</>:tx("My trips")}</nav>
    <section className={planningStyles.planningLead}><div><p className="ri-eyebrow">{editing?source.slug?t("Published package draft","ప్రచురించిన ప్యాకేజీ డ్రాఫ్ట్"):t("Build an independent itinerary","సొంత ప్రయాణ ప్రణాళిక రూపొందించండి"):t("Saved private planning drafts","సేవ్ చేసిన ప్రైవేట్ ప్రణాళికలు")}</p><h1>{editing?current?t("Edit trip draft","ప్రయాణ డ్రాఫ్ట్ మార్చండి"):source.slug?t("Plan this package","ఈ ప్యాకేజీ ప్లాన్ చేయండి"):t("Plan your trip, your way","మీ ప్రయాణం, మీకు నచ్చిన విధంగా"):tx("My trips")}</h1><p>{editing?source.slug?t("Keep the curated itinerary and choose your dates and travelers.","నిర్ణీత మార్గాన్ని అలాగే ఉంచి మీ తేదీలు, ప్రయాణికులను ఎంచుకోండి."):t("Build your own route, select optional services and save a private plan. Estimates are not bookings.","మీ మార్గం రూపొందించి ఐచ్ఛిక సేవలు ఎంచుకుని ప్రైవేట్ ప్రణాళిక సేవ్ చేయండి. అంచనాలు బుకింగ్‌లు కావు."):t("Continue or edit saved drafts here. Demo bookings and holds are managed separately.","సేవ్ చేసిన డ్రాఫ్ట్‌లను ఇక్కడ కొనసాగించండి లేదా మార్చండి. డెమో బుకింగ్‌లు, హోల్డ్‌లు వేరుగా నిర్వహించబడతాయి.")}</p>{locale==="te"&&<small className={planningStyles.planningNote}>తెలుగు ప్రివ్యూ: కేటలాగ్ పేర్లు, మార్గ వివరాలు మరియు మీరు నమోదు చేసిన వివరాలు అసలు భాషలోనే ఉంటాయి.</small>}</div><div className={planningStyles.planningActions}>{editing?<><a href="/trips" className="ri-btn ri-btn-outline">{tx("My trips")}</a>{!source.slug&&<a href="/packages" className={planningStyles.textButton}>{t("Find a curated package instead","రూపొందించిన ప్యాకేజీ వెతకండి")}</a>}</>:<><a href="/customize" className="ri-btn ri-btn-primary">{tx("Create a custom trip")}</a><a href="/bookings" className="ri-btn ri-btn-outline">{t("Demo booking history","డెమో బుకింగ్ చరిత్ర")}</a></>}</div></section>
    {editing&&baseline&&<div className="ri-builder-tip"><strong>{t('Starting point:','ప్రారంభ ప్రణాళిక:')} <span lang="en">{baseline.title}</span></strong><p>{t('Independent custom plan. Edit the copied route, day stops and public sight suggestions; optional activities remain subject to access and feasibility. No fixed tier, package price, hotel, ticket or booking entitlement is copied.','ఇది స్వతంత్ర సొంత ప్రణాళిక. కాపీ చేసిన మార్గం, రోజువారీ స్థలాలు, పబ్లిక్ సందర్శన సూచనలు మార్చుకోండి. కార్యక్రమాలు ప్రవేశం, సాధ్యతపై ఆధారితం. నిర్ణీత టియర్, ప్యాకేజీ ధర, హోటల్, టికెట్ లేదా బుకింగ్ హక్కు కాపీ కాదు.')}</p></div>}
    {guest&&editing&&<p className="ri-builder-tip">{baseline?t("You can plan as a guest. The untouched published day plan can be restored after sign-in if the source is unchanged. Edited day-plan text, private locations and notes must be re-entered.","అతిథిగా ప్లాన్ చేయవచ్చు. పబ్లిక్ మూల ప్రణాళిక మారకపోతే మీరు మార్చని రోజువారీ ప్రణాళిక సైన్ ఇన్ తర్వాత తిరిగి వస్తుంది. మార్చిన రోజువారీ టెక్స్ట్, ప్రైవేట్ ప్రదేశాలు, నోట్స్ మళ్లీ నమోదు చేయాలి."):tx("You can explore, customize and review without signing in. Your recognized public route choices will carry over when you sign in to save; private location, unrecognized stops, the day-by-day plan and notes must be re-entered.")}</p>}{editing&&serviceHint&&<div className="ri-builder-tip"><strong>{tx("Inspired by")} {serviceHint}</strong><p>{tx("The destination and service category have been selected for you. Adjust them freely. This is a generic trip allowance, not a booking, quoted provider rate or reserved service.")}</p></div>}<p role="status" className="ri-builder-status">{busy?editing?'Saving your draft…':'Deleting draft…':notice}</p>
    {error&&<div className="ri-panel" role="alert">{baselineError?t('This published package cannot be used to start a custom plan. It may have changed or been archived.','ఈ ప్రచురించిన ప్యాకేజీతో సొంత ప్రయాణం ప్రారంభించలేము. ఇది మారి ఉండవచ్చు లేదా ఆర్కైవ్ అయి ఉండవచ్చు.'):tx(error)} {baselineError&&<a href="/customize" className="ri-btn ri-btn-outline">{t('Start a blank custom trip','ఖాళీ సొంత ప్రయాణం ప్రారంభించండి')}</a>} {!trips&&<button className="ri-btn ri-btn-outline" onClick={()=>setRetry(retry+1)}>{tx("Retry")}</button>}</div>}
    {!trips&&!error&&<p className="ri-loading" role="status">Getting your trip ready…</p>}
    {trips&&!editing&&(trips.length?<section className="ri-builder-saved">{trips.map(trip=><TripSummary key={trip.id} trip={trip} busy={busy} remove={()=>write(trip.id)}/>)}</section>:<div className="ri-builder-empty"><div><p className="ri-eyebrow">{tx("Start planning")}</p><h2>{guest?t("Sign in to view your drafts","డ్రాఫ్ట్‌లు చూడడానికి సైన్ ఇన్ చేయండి"):t("No saved drafts yet","ఇంకా సేవ్ చేసిన డ్రాఫ్ట్‌లు లేవు")}</h2><p>{guest?t('Sign in to see and save your private trips. You can design a new route as a guest first.','ప్రైవేట్ ప్రయాణాలను చూడడానికి, సేవ్ చేయడానికి సైన్ ఇన్ చేయండి. ముందుగా అతిథిగా కొత్త మార్గం రూపొందించవచ్చు.'):t('Save a curated tour or create your own route from scratch. Nothing is booked until you choose to proceed.','రూపొందించిన టూర్ సేవ్ చేయండి లేదా మీ సొంత మార్గం సృష్టించండి. మీరు నిర్ణయం తీసుకునే వరకు బుకింగ్ జరగదు.')}</p>{guest&&<a href="/login?returnTo=%2Ftrips" className="ri-btn ri-btn-primary mr-2">{tx("Sign in to my trips")}</a>}<a href="/packages" className="ri-btn ri-btn-outline">{tx("Browse tours")}</a></div></div>)}
    {editing&&trips&&<div className="ri-builder-layout">
      <div className="ri-builder-main">
        <ol className="ri-builder-steps" aria-label={tx('Planning steps')}>{steps.map((label,i)=><li key={label} className={i===step?'active':i<step?'complete':''}><button type="button" aria-current={i===step?'step':undefined} disabled={i>step} onClick={()=>{setStep(i);setStepError('')}}><span>{i<step?'✓':i+1}</span><strong>{tx(label)}</strong></button></li>)}</ol>
        <form className="ri-builder-form" noValidate onSubmit={e=>{e.preventDefault();if(step<2)next();else submit()}}>
          {source.slug&&<div className="ri-builder-source"><p className="ri-eyebrow">{source.tier||t('Curated package','రూపొందించిన ప్యాకేజీ')}</p><h2 lang="en">{source.title}</h2><p lang="en">{source.destination}</p><button type="button" onClick={switchCustom} className="ri-btn ri-btn-outline">{tx("Start a separate custom trip")}</button></div>}
          {step===0&&<section className="ri-builder-step">
            <p className="ri-eyebrow">{tx("Step 01 / 03")}</p><h2 ref={stepHeading} tabIndex={-1}>{tx(source.slug?'When are you going?':'Where to next?')}</h2><p className="ri-muted">{tx(source.slug?'Select the start date and number of travelers.':'Arrange your destinations in the order you want to visit.')}</p>
            {!source.slug&&<><div className="ri-route-builder"><datalist id="trip-stop-options">{PUBLIC_TRIP_STOPS.map(x=><option key={x} value={x}/>)}</datalist>{stops.map((stop,i)=><div className="ri-route-row" key={i}><span className="ri-route-marker">{i+1}</span><label>{i===0?tx('First stop'):i===stops.length-1?tx('Final stop'):t('Stop ','స్థలం ')+(i+1)}<input className={field} list="trip-stop-options" placeholder={tx("Enter a city or place")} value={stop} maxLength={80} required onChange={e=>setStops(v=>v.map((old,j)=>i===j?e.target.value:old))}/></label><div className="ri-route-buttons"><button type="button" title={tx("Move stop up")} aria-label={'Move stop '+(i+1)+' up'} disabled={i===0} onClick={()=>moveStop(i,-1)}>↑</button><button type="button" title={tx("Move stop down")} aria-label={'Move stop '+(i+1)+' down'} disabled={i===stops.length-1} onClick={()=>moveStop(i,1)}>↓</button><button type="button" title={tx("Remove stop")} aria-label={'Remove stop '+(i+1)} disabled={stops.length===1} onClick={()=>setStops(v=>v.filter((_,j)=>j!==i))}>×</button></div></div>)}<button type="button" className="ri-btn ri-btn-outline" disabled={stops.length>=12} onClick={()=>setStops(v=>[...v,''])}>{tx("+ Add another stop")}</button></div></>}
            <div className="ri-builder-fields">{!source.slug&&<label>{tx("Duration in days")}<input className={field} type="number" min={1} max={14} value={customDays||''} onChange={e=>setCustomDays(Number(e.target.value))}/></label>}<label>{tx("Start date (IST)")}<input className={field} name="date" type="date" min={new Date(Date.now()+86400000+330*60000).toISOString().slice(0,10)} required value={date} onChange={e=>setDate(e.target.value)}/></label><label>{tx("Travelers")}<input className={field} name="travelers" type="number" value={travelers||''} min={1} max={12} required onChange={e=>setTravelers(Number(e.target.value))}/></label></div>
          </section>}
          {step===1&&<section className="ri-builder-step"><p className="ri-eyebrow">{tx("Step 02 / 03")}</p><h2 ref={stepHeading} tabIndex={-1}>{tx(source.slug?'Your travel details':'What should we arrange?')}</h2><p className="ri-muted">{tx(source.slug?'Your tier keeps its published inclusions and route.':'Select only the services you want in your planning estimate.')}</p>
            {!source.slug&&<><div className="ri-service-choice-grid">{serviceCards.map(s=><label key={s.key} className={'ri-service-choice '+(services.includes(s.key)?'selected':'')}><span className="ri-service-choice-icon" aria-hidden="true">{s.icon}</span><div><strong>{tx(s.title)}</strong><p>{tx(s.desc)}</p></div><input type="checkbox" checked={services.includes(s.key)} onChange={()=>setServices(old=>old.includes(s.key)?old.filter(v=>v!==s.key):[...old,s.key])}/></label>)}</div><p className="ri-builder-tip">{tx("Want to book nothing? Deselect every service for a free itinerary-only draft.")}</p></>}
            {!source.slug&&<CustomItinerary plan={dayPlan} days={customDays} stops={stops} date={date} onChange={setDayPlan}/>}
            {source.tier==='Essential'&&<div className="ri-builder-tip"><strong>{tx("Fixed shared meetup")}</strong><p>{tx("Essential uses a common pickup and return point, with scheduled shared group transport. Independent travel to the meetup is not included.")}</p></div>}
            {source.tier&&source.tier!=='Essential'&&<div className="ri-transfer-fields"><h3>{tx("Door-to-door pickup & return")}</h3><p>{tx("Private transfer quote is separate. No exact address or confirmed pickup time is required now.")}</p><label>{tx("Starting city or locality")}<input className={field} maxLength={100} value={origin} onChange={e=>setOrigin(e.target.value)}/></label><label>{tx("Approximate one-way distance to route start")}<select className={field} value={band} onChange={e=>setBand(e.target.value as typeof band)}><option value="unknown">Not sure — quote needed</option><option value="local">{t("Within city • approx. 5-30 km","నగరంలో • సుమారు 5–30 కి.మీ.")}</option><option value="regional">{t("Regional • approx. 30-150 km","ప్రాంతీయ • సుమారు 30–150 కి.మీ.")}</option><option value="intercity">{t("Intercity • approx. 150-350 km","నగరాల మధ్య • సుమారు 150–350 కి.మీ.")}</option><option value="long">{t("Long distance • approx. 350-700 km","దూర ప్రయాణం • సుమారు 350–700 కి.మీ.")}</option></select></label></div>}
            {source.tier==='Essential'&&<p className="ri-builder-tip">{t('Breakfast, lunch and dinner are included in the Essential estimate.','Essential అంచనాలో అల్పాహారం, మధ్యాహ్నం మరియు రాత్రి భోజనం ఉన్నాయి.')}</p>}
            {source.tier&&source.tier!=='Essential'&&<fieldset className="ri-builder-preferences"><legend className="font-bold">{t('Meal arrangements','భోజన ఏర్పాట్లు')}</legend><label className="block mt-3"><input type="radio" name="package-meal" checked={meal==='self-arranged'} onChange={()=>setMeal('self-arranged')}/> {t('Self-arranged meals (base price)','సొంత భోజన ఏర్పాట్లు (మూల ధర)')}</label><label className="block mt-3"><input type="radio" name="package-meal" checked={meal==='included'} onChange={()=>setMeal('included')}/> {t('Breakfast, lunch and dinner allowance','అల్పాహారం, మధ్యాహ్నం మరియు రాత్రి భోజన అంచనా')} {packageDays>0&&<>+{money(packageMealExtra(source.tier,packageDays))} / {t('person','వ్యక్తి')}</>}</label><p className="ri-muted mt-2">{t('Illustrative daily food allowance only; no restaurant or menu is confirmed.','రోజువారీ భోజన అంచనా మాత్రమే; రెస్టారెంట్ లేదా మెనూ నిర్ధారించలేదు.')}</p></fieldset>}
            {!source.tier&&(source.slug||services.some(k=>k!=='activities'))&&<div className="ri-builder-preferences"><h3>{tx("Service preferences")}</h3><div className="ri-builder-fields">{(Object.keys(options) as (keyof typeof options)[]).filter(key=>!!source.slug||services.includes(key)).map(key=><label key={key} className="capitalize">{tx(key)}<select className={field} value={preferences[key]} onChange={e=>setPreferences(old=>({...old,[key]:e.target.value}))}>{['Flexible',...options[key]].map(o=><option key={o} value={o}>{tx(o)}</option>)}</select></label>)}</div></div>}
{!source.slug&&<CustomServicePreferences value={customPrefs} onChange={setCustomPrefs} services={services} transport={preferences.transport} days={customDays} travelers={travelers}/>}
          </section>}
          {step===2&&<section className="ri-builder-step"><p className="ri-eyebrow">{tx("Step 03 / 03")}</p><h2 ref={stepHeading} tabIndex={-1}>{tx("Ready to save your plan?")}</h2><p className="ri-muted">{tx("Review your choices. You can return to any earlier step to make changes.")}</p><dl className="ri-review-list"><div><dt>{tx("Route")}</dt><dd>{source.slug?destination:stops.map(s=>s.trim()).join(" → ")}</dd></div><div><dt>{tx("Start date & guests")}</dt><dd>{date} · {travelers} traveler{travelers!==1?'s':''}</dd></div>{!source.slug&&tripDayDate(date,customDays-1)&&<div><dt>{t("Final date","చివరి తేదీ")}</dt><dd>{tripDayDate(date,customDays-1)}</dd></div>}<div><dt>{tx(source.slug?'Package':'Services')}</dt><dd>{source.slug?source.title+' · '+(source.tier||'Package'):services.length?serviceCards.filter(s=>services.includes(s.key)).map(s=>tx(s.title)).join(', '):tx('Itinerary only')}</dd></div>{source.tier&&selectedMeal&&<div><dt>{t('Meals','భోజనం')}</dt><dd>{selectedMeal==='included'?t('Breakfast, lunch and dinner included','అల్పాహారం, మధ్యాహ్నం మరియు రాత్రి భోజనం ఉన్నాయి'):t('Self-arranged, not included','సొంత ఏర్పాట్లు, ధరలో లేవు')}</dd></div>}{source.slug&&mode==='door'&&<div><dt>{tx("Transfer origin")}</dt><dd>{origin} · separate quote pending</dd></div>}</dl>{!source.slug&&<CustomArrangementSummary value={activeCustomPrefs} services={services} transport={preferences.transport} days={customDays} travelers={travelers} estimate={estimate}/>}{!source.slug&&dayPlan&&<DayPlanSummary plan={normalizeDayPlan(dayPlan)??[]} date={date}/>}<label>{tx("Optional notes")}<textarea name="notes" className={field} rows={4} maxLength={500} value={notes} onChange={e=>setNotes(e.target.value)} placeholder={tx("Preferences or special planning notes. No sensitive information.")}/></label><p className="ri-builder-tip">{tx("This saves a private planning draft only. No live availability, payment, actual pickup or booking.")}</p></section>}
          {stepError&&<p role="alert" className="ri-builder-error">{tx(stepError)}{guest&&stepError.includes('could not retain')&&<> <a className="underline" href={'/login?returnTo='+encodeURIComponent(typeof window!=='undefined'?location.pathname+location.search:'/customize')}>{tx("Sign in without restoring")}</a></>}</p>}
          <div className="ri-builder-actions">{step>0?<button type="button" className="ri-btn ri-btn-outline" onClick={()=>{setStep(s=>s-1);setStepError('')}}>{t("← Back","← వెనక్కి")}</button>:<a href={source.slug?'/packages/'+source.slug:'/packages'} className="ri-btn ri-btn-outline">{tx("Browse tours")}</a>}<button className={button} disabled={busy}>{step<2?t('Continue →','కొనసాగించండి →'):tx(guest?'Sign in to save':source.slug&&mode==='door'?'Save transfer request':'Save my trip draft')}</button></div>
        </form>
      </div>
      <aside className="ri-builder-summary"><div className="ri-builder-summary-body"><p className="ri-eyebrow">{tx("Your plan")}</p><h2>{source.slug?source.title:t('Custom route','సొంత మార్గం')}</h2><p className="ri-muted">{source.slug?(source.tier||t('Curated package','రూపొందించిన ప్యాకేజీ')):customDays+' '+tx('days')} · {travelers||'—'} traveler{travelers!==1?'s':''}</p><ol className="ri-summary-route">{(source.slug?[source.destination]:stops.filter(s=>s.trim())).map((s,i)=><li key={i}><span>{i+1}</span>{s}</li>)}</ol>
      {source.slug?<><p className="ri-summary-label">{tx("Package estimate")}</p><strong className="ri-summary-price">{tx(packageTotal!==null?money(packageTotal):'Calculated on save')}</strong>{source.tier&&selectedMeal&&<p className="ri-muted">{selectedMeal==='included'?t('All daily meals allowance included','రోజువారీ భోజనాల అంచనా ఉంది'):t('Meals self-arranged; excluded','భోజనం మీ ఏర్పాటు; ధరలో లేదు')}</p>}{source.tier&&mode==='door'&&<p className="ri-muted">{tx("Additional door transfer")} {privateEstimate?money(privateEstimate.low)+' – '+money(privateEstimate.high):'quote pending'}; separate from package.</p>}</>:<><p className="ri-summary-label">{tx("Estimated group budget")}</p><strong className="ri-summary-price">{estimate?estimate.high===0?'₹0':money(estimate.low)+' – '+money(estimate.high):'—'}</strong><dl className="ri-summary-breakdown">{serviceCards.map(s=><div key={s.key}><dt>{tx(s.title)}</dt><dd>{estimate?.breakdown[s.key]?money(estimate.breakdown[s.key]):!services.includes(s.key)?t('Own arrangement / excluded','సొంత ఏర్పాటు / చేర్చలేదు'):t('No paid allowance','చెల్లించాల్సిన అంచనా లేదు')}</dd></div>)}</dl><CustomArrangementSummary value={activeCustomPrefs} services={services} transport={preferences.transport} days={customDays} travelers={travelers} estimate={estimate}/></>}
      <p className="ri-summary-disclosure">{tx("Indicative planning estimate, not a supplier quote. The server recalculates when saving. Taxes, unlisted tickets and travel to pickup are excluded.")}</p></div></aside>
    </div>}
    {editing&&!source.slug&&children}
  </main></>
}
