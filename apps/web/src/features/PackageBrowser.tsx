'use client'
import {LineIcon} from '@/components/LineIcon'
import {useLocale} from '@/lib/locale'
import {discoveryText} from '@/features/discoveryLocale'
import {useEffect,useRef,useState} from 'react'
import {Header} from '@/components/Header'
import {FilterSheet} from '@/components/FilterSheet'
import {readCustomerSession} from '@/lib/customerSessionRead'
import {deadlineRead} from '@/lib/deadlineRead'
import {RecentlyViewedTrips} from './RecentlyViewedTrips'
import {searchSuggestions} from './searchSuggestions'
import {readRecentSearches,recordRecentSearch,clearRecentSearches,RECENT_SEARCH_KEY} from './recentTravel'
import {PackageCard} from '@/components/PackageCard'
import {filters,money,type CatalogPage,type Tour} from './tours'
import {packageDefaults,parsePackageSearch,packageSearchQuery,packageSearchPath,normalizeSearch,validBudget,budgetSliderValue,sliderBudget,MAX_QUICK_BUDGET,packageDateBounds,parseDestinationChoices,mergeDestinationChoices,changeDiscoveryLocation,type DestinationChoice,PACKAGE_THEMES,PACKAGE_ACTIVITIES,type PackageActivity,type PackageTheme,type PackageCriteria,type SearchState} from './packageSearch'
import styles from './PackageSearch.module.css'
import {departureDate} from './departureSchedule'
import {captureResultsScroll,readResultsScroll,mergeResultsScroll,restoreResultsY,isResultHistoryReturn,type ResultsLayout,type ResultsScroll} from './packageScroll'

type CardsPage=CatalogPage&{departureCities?:string[];budgetAlternatives?:Tour[]}
const control='mt-2 block w-full min-w-0 rounded-xl border border-ink/20 bg-canvas px-3 py-3 text-base font-normal'
const sortLabel=(v:string)=>filters.sort.options.find(([id])=>id===v)?.[1]??v
function filterLabel(key:keyof PackageCriteria,value:string,tx:(s:string)=>string){
 const labels:Record<keyof PackageCriteria,string>={q:tx('Search')+': '+value,destination:tx('Destination')+': '+value.replace(/-/g,' '),region:tx('Region')+': '+tx(value),pickup:tx('Departure city')+': '+value,date:tx('Departure date')+': '+departureDate(value).full,flex:tx('Flexible within 3 days'),days:value==='long-weekend'?tx('Long-weekend length (3-4 days)'):value+' '+tx(value==='1'?'day':'days'),budget:tx('Up to')+' '+money(Number(value))+' '+tx('/ person'),sort:tx('Sort by')+': '+tx(sortLabel(value)),theme:tx('Travel style')+': '+tx(PACKAGE_THEMES[value as keyof typeof PACKAGE_THEMES]??value),activity:tx('Itinerary activity')+': '+tx(PACKAGE_ACTIVITIES[value as keyof typeof PACKAGE_ACTIVITIES]??value)}
 return labels[key]
}
export function PackageBrowser({initial}:{initial:SearchState}){
 const {locale,t}=useLocale();const tx=(english:string)=>discoveryText(locale,english)
 const [search,setSearch]=useState(initial)
 const [filtersOpen,setFiltersOpen]=useState(false)
 const [advancedOpen,setAdvancedOpen]=useState(Boolean(initial.criteria.theme||initial.criteria.activity||initial.criteria.date||initial.criteria.flex))
 const [layout,setLayout]=useState<ResultsLayout>('grid')
 const layoutRef=useRef<ResultsLayout>('grid'),resultsLoaded=useRef(false),pendingScroll=useRef<{path:string;marker:ResultsScroll}|null>(null),scrollTimer=useRef<ReturnType<typeof setTimeout>|null>(null)
 const [restoreVersion,setRestoreVersion]=useState(0)
 const [guestHistory,setGuestHistory]=useState(false),[recent,setRecent]=useState<string[]>([]),[historyNotice,setHistoryNotice]=useState('')
 const suppressed=useRef('')
 const searchRef=useRef(initial),field=useRef<HTMLInputElement>(null),count=useRef<HTMLHeadingElement>(null),debounce=useRef<ReturnType<typeof setTimeout>|null>(null)
 const {criteria,page}=search
 const [draftQ,setDraftQ]=useState(initial.criteria.q),[draftBudget,setDraftBudget]=useState(initial.criteria.budget)
 const [retry,setRetry]=useState(0),[result,setResult]=useState<CardsPage>(),[error,setError]=useState(''),[cities,setCities]=useState<string[]>([])
 const [destinations,setDestinations]=useState<DestinationChoice[]>([]),[destinationPage,setDestinationPage]=useState(1),[destinationMore,setDestinationMore]=useState(false),[destinationLoading,setDestinationLoading]=useState(true),[destinationError,setDestinationError]=useState(false),[destinationRetry,setDestinationRetry]=useState(0)
 const selectedDestination=destinations.find(item=>item.slug===criteria.destination)
 const destinationOptions=destinations.filter(item=>!criteria.region||item.region===criteria.region)
 const matches=result?.items??[],active=Object.entries(criteria).filter(([,value])=>value) as [keyof PackageCriteria,string][]
 const budgetInvalid=!validBudget(draftBudget)
 const budget=criteria.budget?Number(criteria.budget):0
 const alternatives=(!matches.length&&result?.total===0&&budget>0?(result.budgetAlternatives??[]).filter(t=>t.price>budget):[]).slice(0,3)
 const suggestions=result?.total===0&&!alternatives.length&&draftQ.trim()===criteria.q?searchSuggestions(criteria.q):[]

 useEffect(()=>{
   const controller=new AbortController(),{signal}=controller
   const params=packageSearchQuery(search);params.set('view','cards');params.set('page',String(page))
   let timedOut=false;let timeout:ReturnType<typeof setTimeout>|undefined
   const timer=setTimeout(async()=>{
     timeout=setTimeout(()=>{timedOut=true;controller.abort();setError("Catalogue request timed out. Try again.")},10000)
     try{
       const response=await fetch('/api/packages?'+params,{signal,cache:'no-store'})
       if(!response.ok){if(!signal.aborted)setError(response.status===400?'Check your search or filters.':'Catalogue unavailable.');return}
       const data:CardsPage=await response.json()
       if(!Array.isArray(data.items)||!Number.isInteger(data.total)||!Number.isInteger(data.limit)||data.limit<1)throw Error()
       if(!signal.aborted){setResult(data);setError('');if(Array.isArray(data.departureCities))setCities(data.departureCities.filter(city=>typeof city==='string'&&city.length>0))}
     }catch{if(!signal.aborted&&!timedOut)setError('Could not load packages.')}finally{if(timeout)clearTimeout(timeout)}
   },120)
   return()=>{clearTimeout(timer);if(timeout)clearTimeout(timeout);controller.abort()}
 },[search,retry,page])

 useEffect(()=>{
   const controller=new AbortController()
   setDestinationLoading(true);setDestinationError(false)
   deadlineRead('/api/destinations?page='+destinationPage+'&limit=24',{signal:controller.signal,cache:'no-store'},async response=>{
     if(!response.ok)throw Error('Catalogue unavailable')
     return parseDestinationChoices(await response.json())
   }).then(data=>{
     if(!controller.signal.aborted){
       setDestinations(old=>mergeDestinationChoices(old,data.items));setDestinationMore(data.more)
     }
   }).catch(()=>{if(!controller.signal.aborted)setDestinationError(true)})
     .finally(()=>{if(!controller.signal.aborted)setDestinationLoading(false)})
   return()=>controller.abort()
 },[destinationPage,destinationRetry])
 useEffect(()=>{
   let mounted=true
   async function check(){
     try{
       const session=await readCustomerSession()
       if(!mounted)return
       const guest=session.status===401
       setGuestHistory(guest)
       setRecent(guest?readRecentSearches():[])
     }catch{if(mounted){setGuestHistory(false);setRecent([])}}
   }
   const restore=(event:PageTransitionEvent)=>{if(event.persisted)void check()}
   const storage=(event:StorageEvent)=>{if(event.key===RECENT_SEARCH_KEY||event.key===null)void check()}
   void check()
   window.addEventListener('pageshow',restore);window.addEventListener('storage',storage)
   return()=>{mounted=false;window.removeEventListener('pageshow',restore);window.removeEventListener('storage',storage)}
 },[])
 useEffect(()=>{
   if(!guestHistory||!result)return
   const current=packageSearchPath({criteria:search.criteria,page:1})
   if(suppressed.current===current)return
   setRecent(recordRecentSearch(search,result.departureCities))
 },[guestHistory,result,search])
 // Only current session-history entries carry this public scroll marker; never
 // persist query text or any coordinate in application storage.
 function resultDocumentTop(){
   const node=document.getElementById('package-results')
   return node?node.getBoundingClientRect().top+window.scrollY:null
 }
 function clearScrollTimer(){if(scrollTimer.current!==null){clearTimeout(scrollTimer.current);scrollTimer.current=null}}
 function saveScroll(){
   if(!resultsLoaded.current||pendingScroll.current||location.pathname!=='/packages')return
   const marker=captureResultsScroll(window.scrollY,resultDocumentTop(),layoutRef.current)
   if(!marker)return
   const before=readResultsScroll(history.state)
   if(before&&before.layout===marker.layout&&before.mode===marker.mode&&before.offset===marker.offset)return
   try{history.replaceState(mergeResultsScroll(history.state,marker),'')}catch{/* native browser history may be unavailable */}
 }
 function queueScrollRestore(state:unknown,path:string){
   const marker=readResultsScroll(state)
   pendingScroll.current=marker?{path,marker}:null
   if(marker){layoutRef.current=marker.layout;setLayout(marker.layout)}
   setRestoreVersion(v=>v+1)
 }
 function cancelScrollRestore(){if(pendingScroll.current){pendingScroll.current=null;setRestoreVersion(v=>v+1)}}
 function chooseLayout(next:ResultsLayout){cancelScrollRestore();layoutRef.current=next;setLayout(next)}
 useEffect(()=>{
   resultsLoaded.current=Boolean(result&&!error)
   const wanted=pendingScroll.current
   if(!wanted||!resultsLoaded.current||wanted.path!==packageSearchPath(search)||wanted.marker.layout!==layout)return
   // Let the resolved result collection and its selected grid/list layout paint.
   let inner=0
   const frame=requestAnimationFrame(()=>{inner=requestAnimationFrame(()=>{
     if(pendingScroll.current!==wanted||wanted.path!==packageSearchPath(searchRef.current))return
     const maxY=Math.max(0,document.documentElement.scrollHeight-window.innerHeight)
     const y=restoreResultsY(wanted.marker,resultDocumentTop(),maxY)
     pendingScroll.current=null
     if(y!==null)window.scrollTo({top:y,behavior:'instant'})
   })})
   return()=>{cancelAnimationFrame(frame);if(inner)cancelAnimationFrame(inner)}
 },[result,error,search,layout,restoreVersion])
 useEffect(()=>{
   const navigation=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined
   if(isResultHistoryReturn(navigation?.type))queueScrollRestore(history.state,packageSearchPath(searchRef.current))
   const onScroll=()=>{
     if(scrollTimer.current!==null||pendingScroll.current||!resultsLoaded.current)return
     scrollTimer.current=setTimeout(()=>{scrollTimer.current=null;saveScroll()},500)
   }
   const onPageHide=()=>{clearScrollTimer();saveScroll()}
   const onPageShow=(event:PageTransitionEvent)=>{if(event.persisted)queueScrollRestore(history.state,packageSearchPath(searchRef.current))}
   const onClick=(event:MouseEvent)=>{
     if(event.button!==0||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return
     const link=event.target instanceof Element?event.target.closest('a[href]'):null
     if(!(link instanceof HTMLAnchorElement)||link.target&&link.target!=='_self')return
     const url=new URL(link.href,location.origin)
     if(url.origin===location.origin&&/^\/packages\/[a-z0-9-]+$/.test(url.pathname)){clearScrollTimer();saveScroll()}
   }
   const onKey=(event:KeyboardEvent)=>{if(['ArrowDown','ArrowUp','PageUp','PageDown','Home','End',' ','Tab','Enter'].includes(event.key))cancelScrollRestore()}
   window.addEventListener('scroll',onScroll,{passive:true});window.addEventListener('pagehide',onPageHide);window.addEventListener('pageshow',onPageShow)
   window.addEventListener('wheel',cancelScrollRestore,{passive:true});window.addEventListener('touchstart',cancelScrollRestore,{passive:true});window.addEventListener('pointerdown',cancelScrollRestore,{passive:true});window.addEventListener('keydown',onKey)
   document.addEventListener('click',onClick,true)
   return()=>{clearScrollTimer();window.removeEventListener('scroll',onScroll);window.removeEventListener('pagehide',onPageHide);window.removeEventListener('pageshow',onPageShow);window.removeEventListener('wheel',cancelScrollRestore);window.removeEventListener('touchstart',cancelScrollRestore);window.removeEventListener('pointerdown',cancelScrollRestore);window.removeEventListener('keydown',onKey);document.removeEventListener('click',onClick,true)}
 },[])
 function clearHistory(){
   suppressed.current=packageSearchPath({criteria:searchRef.current.criteria,page:1})
   if(clearRecentSearches()){setRecent([]);setHistoryNotice('Recent searches cleared from this browser.')}
   else setHistoryNotice('Your browser could not clear recent searches.')
 }
 function useRecent(value:string){
   setHistoryNotice('');suppressed.current='';cancelPending()
   transition(parsePackageSearch(new URLSearchParams(value)),true,true)
 }
 function clearSearchText(){
   cancelPending();setDraftQ('')
   const budgetValue=validBudget(draftBudget)?draftBudget:searchRef.current.criteria.budget
   transition({criteria:{...searchRef.current.criteria,q:'',budget:budgetValue},page:1},true,false)
   field.current?.focus()
 }
 function cancelPending(){if(debounce.current!==null){clearTimeout(debounce.current);debounce.current=null}}
 function transition(next:SearchState,writeHistory=true,syncDraft=true){
   const canonical=normalizeSearch(next),previousPath=packageSearchPath(searchRef.current),nextPath=packageSearchPath(canonical)
   if(syncDraft){setDraftQ(canonical.criteria.q);setDraftBudget(canonical.criteria.budget)}
   if(previousPath===nextPath)return
    suppressed.current='';setHistoryNotice('')
   if(writeHistory){clearScrollTimer();saveScroll();cancelScrollRestore()}
   resultsLoaded.current=false;searchRef.current=canonical;setSearch(canonical);setResult(undefined);setError('')
   if(writeHistory){window.history.pushState(null,'',nextPath);window.dispatchEvent(new Event('roam:package-search-change'))}
 }
 useEffect(()=>{
   function restore(event:PopStateEvent){
     if(location.pathname!=='/packages')return
     cancelPending();clearScrollTimer()
     const next=parsePackageSearch(new URLSearchParams(location.search))
     queueScrollRestore(event.state,packageSearchPath(next))
     transition(next,false,true)
   }
   window.addEventListener('popstate',restore)
   return()=>{window.removeEventListener('popstate',restore);cancelPending()}
 },[])
 function applyInputs(q=draftQ,budgetValue=draftBudget,syncDraft=true){
   cancelPending()
   if(!validBudget(budgetValue))return
   transition({criteria:{...searchRef.current.criteria,q,budget:budgetValue},page:1},true,syncDraft)
 }
 function schedule(q:string,budgetValue:string){
   cancelPending()
   if(!validBudget(budgetValue))return
   debounce.current=setTimeout(()=>applyInputs(q,budgetValue,false),350)
 }
 function changeFilter<K extends keyof PackageCriteria>(key:K,value:PackageCriteria[K]){
   cancelPending()
   const next={...searchRef.current.criteria,q:draftQ,budget:validBudget(draftBudget)?draftBudget:searchRef.current.criteria.budget,[key]:value}
   if(key==='region'||key==='destination'){transition(changeDiscoveryLocation(next,key,String(value),destinations));return}
   transition({criteria:next,page:1})
 }
 function clear(){cancelPending();transition({criteria:packageDefaults,page:1});setDraftQ('');setDraftBudget('');field.current?.focus()}
 function movePage(nextPage:number){cancelPending();transition({criteria:searchRef.current.criteria,page:nextPage});count.current?.focus()}
 function reload(){resultsLoaded.current=false;setResult(undefined);setError('');setRetry(n=>n+1)}
 const dateBounds=packageDateBounds()
 const selectedCity=criteria.pickup&&cities.find(city=>city.toLowerCase()===criteria.pickup.toLowerCase())
 const cityValue=selectedCity||criteria.pickup
 return <><Header/><main lang={locale} id="main-content" tabIndex={-1} className="ri-workflow ri-results mx-auto max-w-7xl px-5 pt-5 pb-16 lg:px-10">
   <nav aria-label={tx("Breadcrumb")} className="text-sm text-muted"><a href="/" className="text-brand">{tx("Home")}</a> <span aria-hidden="true" className="mx-2">/</span> {tx("Tour packages")}</nav>
   <section className="ri-page-lead"><h1>{t("Explore tours & destinations","టూర్లు, గమ్యస్థానాలు చూడండి")}</h1><p>{t("Compare routes and travel tiers, then review demo dates or plan independently.","మార్గాలు, ప్రయాణ స్థాయిలను పోల్చి డెమో తేదీలను చూడండి లేదా స్వతంత్రంగా ప్లాన్ చేయండి.")} <small>{t("Illustrative per-person rates; no real booking or charge.","ఉదాహరణ వ్యక్తిగత ధరలు; నిజమైన బుకింగ్ లేదా ఛార్జీ లేదు.")}</small></p>{locale==="te"&&<p lang="te">పేర్లు, ప్రయాణ వివరాలు ప్రస్తుతం ఇంగ్లీష్‌లో ఉంటాయి. ప్రదేశాలను ఇంగ్లీష్‌లో వెతకండి.</p>}</section>
   <section id="destination-choices" className={styles.discoveryChooser} aria-labelledby="destination-heading">
     <h2 id="destination-heading" className={styles.discoveryCompactTitle}>{tx("Explore by destination")}</h2>
     <div className={styles.discoveryControls}>
       <label>{tx("Region")}<select className={control} value={criteria.region} onChange={e=>changeFilter('region',e.target.value)}><option value="">{tx("Any region")}</option>{filters.region.options.map(([value,label])=><option key={value} value={value}>{tx(label)}</option>)}</select></label>
       <label>{tx("Destination")}<select className={control} value={criteria.destination} onChange={e=>changeFilter('destination',e.target.value)}><option value="">{tx("Any destination")}</option>{criteria.destination&&!destinationOptions.some(item=>item.slug===criteria.destination)&&<option value={criteria.destination}>{selectedDestination?.place||criteria.destination.replace(/-/g,' ')} ({tx("Current selection")})</option>}{destinationOptions.map(item=><option key={item.slug} value={item.slug}>{item.place}</option>)}</select></label>
       {selectedDestination&&<div className={styles.discoveryGuide}><a href={'/destinations/'+selectedDestination.slug}>{tx("About this destination")} &rarr;</a></div>}
     </div>
     {destinationLoading&&<p role="status" className={styles.discoveryStatus}>{tx("Loading destination choices.")}</p>}
     {destinationError&&<p role="status" className={styles.discoveryStatus}>{tx("Destination choices could not load. Package search is still available.")} <button type="button" onClick={()=>setDestinationRetry(n=>n+1)}>{tx("Retry")}</button></p>}
     {destinationMore&&!destinationLoading&&!destinationError&&destinationPage<10000&&<button type="button" className={styles.moreDestinations} onClick={()=>setDestinationPage(n=>n+1)}>{tx("Load more destinations")}</button>}
   </section>
   <FilterSheet open={filtersOpen} onOpenChange={setFiltersOpen} activeCount={active.length} title={tx("Filter packages")} triggerLabel={tx("Filters")} description={tx("Adjust your criteria. Changes update your search; close when ready.")}><form role="search" onSubmit={e=>{e.preventDefault();applyInputs();if(filtersOpen)setFiltersOpen(false);else count.current?.focus()}} className={'ri-panel ri-results-filter '+styles.filters}>
     <div className={styles.query}><label htmlFor="package-search-text">{tx("Find a place or attraction")}</label><div className={styles.searchInput}><input id="package-search-text" ref={field} type="search" maxLength={100} className={control+(draftQ?' pr-12':'')} placeholder="Araku, Borra Caves, Charminar" value={draftQ} onChange={e=>{setDraftQ(e.target.value);schedule(e.target.value,draftBudget)}}/>{draftQ&&<button type="button" aria-label={tx("Clear search text")} title={tx("Clear search text")} className={styles.clearInput} onClick={clearSearchText}>×</button>}</div></div>
     <label>{tx("Departure city")}<select className={control} value={cityValue} onChange={e=>changeFilter('pickup',e.target.value)}><option value="">{tx("Any departure city")}</option>{criteria.pickup&&!selectedCity&&<option value={criteria.pickup}>{criteria.pickup} {t("(not in current options)","(ప్రస్తుత ఎంపికల్లో లేదు)")}</option>}{cities.map(city=><option key={city} value={city}>{city}</option>)}</select></label>
     <label>{tx("Duration")}<select className={control} value={criteria.days} onChange={e=>changeFilter('days',e.target.value)}><option value="">{tx("Any duration")}</option><option value="long-weekend">{tx("Long-weekend length (3-4 days)")}</option>{criteria.days&&criteria.days!=='long-weekend'&&!filters.days.options.some(([id])=>id===criteria.days)&&<option value={criteria.days}>{criteria.days} {tx("days")}</option>}{filters.days.options.map(([value,label])=><option key={value} value={value}>{tx(label)}</option>)}</select></label>
     <div className={styles.budgetControl}><label htmlFor="package-budget">{tx("Max INR / person")}</label><input id="package-budget" type="number" min={1} max={999999999} step={1} list="package-budget-ideas" className={control} placeholder={tx("Any budget")} value={draftBudget} onChange={e=>{setDraftBudget(e.target.value);schedule(draftQ,e.target.value)}} aria-invalid={budgetInvalid||undefined}/><datalist id="package-budget-ideas">{filters.budget.options.map(([value,label])=><option key={value} value={value} label={tx(label)}/>)}</datalist><label className={styles.budgetSliderLabel} htmlFor="quick-budget">{tx("Quick budget")} <span>{budgetInvalid?tx('Enter exact amount'):draftBudget&&Number(draftBudget)>50000?tx('Custom amount'):draftBudget?money(Number(draftBudget)):tx('Any budget')}</span></label><input id="quick-budget" className={styles.budgetSlider} type="range" min={500} max={MAX_QUICK_BUDGET} step={500} value={budgetSliderValue(draftBudget)} aria-valuetext={draftBudget&&validBudget(draftBudget)&&Number(draftBudget)>50000?tx('Custom amount in field'):draftBudget&&validBudget(draftBudget)?money(Number(draftBudget)):tx('Any budget')} onChange={e=>{const value=sliderBudget(Number(e.target.value));if(value!==undefined){setDraftBudget(value);schedule(draftQ,value)}}}/></div>
     <label>{tx("Sort by")}<select className={control} value={criteria.sort} onChange={e=>changeFilter('sort',e.target.value)}><option value="">{tx("Featured")}</option>{filters.sort.options.map(([value,label])=><option key={value} value={value}>{tx(label)}</option>)}</select></label>
     <details className={styles.advancedFilters} open={advancedOpen} onToggle={e=>setAdvancedOpen(e.currentTarget.open)}><summary>{t("Travel dates and itinerary preferences","ప్రయాణ తేదీలు, మార్గ ప్రాధాన్యతలు")}{(criteria.theme||criteria.activity||criteria.date)?<span>{t("Selected","ఎంచుకున్నవి")}</span>:null}</summary><div className={styles.advancedGrid}>
     <label>{tx("Travel style")}<select className={control} value={criteria.theme} onChange={e=>changeFilter('theme',e.target.value as PackageTheme)}><option value="">{tx("Any style")}</option>{Object.entries(PACKAGE_THEMES).map(([value,label])=><option key={value} value={value}>{tx(label)}</option>)}</select><small className={styles.styleNote}>{tx("Matches published itinerary text")}</small></label>
     <label>{tx("Itinerary activity")}<select className={control} value={criteria.activity} onChange={e=>changeFilter('activity',e.target.value as PackageActivity)}><option value="">{tx("Any activity")}</option>{Object.entries(PACKAGE_ACTIVITIES).map(([value,label])=><option key={value} value={value}>{tx(label)}</option>)}</select><small className={styles.styleNote}>{tx("Listed activity; weather and access permitting")}</small></label>
     <label>{tx("Departure date")}<input type="date" className={control} min={dateBounds.min} max={dateBounds.max} aria-label={tx("Ordinary demo departure date")} value={criteria.date} onChange={e=>changeFilter('date',e.target.value)}/></label>
     <label>{tx("Flexible dates")}<select className={control} value={criteria.flex} disabled={!criteria.date} onChange={e=>changeFilter('flex',e.target.value)}><option value="">{tx("Exact date")}</option><option value="3">± 3 {tx("days")}</option></select></label>
     </div></details>
     <button type="submit" className="ri-btn ri-btn-primary" disabled={budgetInvalid}>{tx("Find packages")}</button>
     {budgetInvalid&&<p className={styles.validation} role="alert">{tx("Enter a whole-rupee budget from 1 to 999,999,999, or leave it blank.")}</p>}
   </form></FilterSheet>
   {guestHistory&&(recent.length>0||historyNotice)&&<details className={styles.recentSearches} aria-label={tx("Recent searches")}><summary className={styles.recentSummary}>{tx("Recent searches")} ({recent.length})</summary>
     <div className={styles.recentHeading}><div><p>{tx("Public catalogue filters saved only in this browser.")}</p></div>{recent.length>0&&<button className={styles.clear} type="button" onClick={clearHistory}>{tx("Clear history")}</button>}</div>
     {historyNotice&&<p role="status">{tx(historyNotice)}</p>}
     <div className={styles.recentChips}>{recent.map(value=>{
       const item=parsePackageSearch(new URLSearchParams(value)),labels=Object.entries(item.criteria).filter(([,v])=>Boolean(v)).map(([key,v])=>filterLabel(key as keyof PackageCriteria,v,tx))
       return <button className={styles.recentChip} key={value} type="button" onClick={()=>useRecent(value)}><span aria-hidden="true">↺</span>{labels.join(' · ')}</button>
     })}</div>
   </details>}
   {active.length>0&&<div className={styles.applied} aria-label={tx("Applied filters")}><span>{tx("Filters applied")}</span>{active.map(([key,value])=><button key={key} type="button" className={styles.chip} aria-label={tx('Remove')+' '+filterLabel(key,value,tx)} onClick={()=>changeFilter(key,'')}>{filterLabel(key,value,tx)} <span aria-hidden="true">×</span></button>)}<button type="button" className={styles.clear} onClick={clear}>{tx("Clear all")}</button></div>}
   <div className={styles.resultsHeader}><h2 ref={count} tabIndex={-1} role="status" className="font-semibold text-lg">{error||(!result?'Loading packages…':result.total+' '+(result.total===1?'package':'packages'))}</h2><div className={styles.resultsTools}><span>{result&&matches.length>0?'Showing '+((page-1)*result.limit+1)+'–'+Math.min(page*result.limit,result.total):'All prices are estimates'}</span><div className={styles.viewToggle} role="group" aria-label={tx("Package display")}><button type="button" aria-pressed={layout==='grid'} aria-controls={matches.length?"package-results":undefined} onClick={()=>chooseLayout('grid')}><LineIcon name="grid" size={18}/>{tx("Grid")}</button><button type="button" aria-pressed={layout==='list'} aria-controls={matches.length?"package-results":undefined} onClick={()=>chooseLayout('list')}><LineIcon name="list" size={18}/>{tx("List")}</button></div></div></div>
   {error&&<div className="ri-empty"><p role="alert">{tx(error)} {tx('Please try again.')}</p><button type="button" className="ri-btn ri-btn-outline" onClick={reload}>{tx("Retry")}</button></div>}
   {!result&&!error&&<div className="ri-loading" aria-hidden="true">{tx("Finding packages.")}</div>}
   {result&&(matches.length?<div id="package-results" className={layout==="grid"?styles.resultsGrid:styles.resultsList}>{matches.map(tour=><PackageCard key={tour.id} tour={tour} dateFiltered={Boolean(criteria.date)}/>)}</div>:result.total>0?<div className="ri-empty"><h2 className="text-2xl font-semibold">{tx("This results page is empty")}</h2><p className="mt-2 text-muted">{tx("Matching packages exist on another page.")}</p><button type="button" className="ri-btn ri-btn-primary mt-4" onClick={()=>movePage(1)}>{tx("Back to first page")}</button></div>:<section className={styles.empty} aria-labelledby="empty-title">
      <p className={styles.eyebrow}>{tx("Let's find your next escape")}</p><h2 id="empty-title">{tx("No exact package match")}</h2>
      {suggestions.length>0&&<div className={styles.suggestions}><p className={styles.suggestionTitle}>{tx("Did you mean one of these places?")}</p><p>{tx("Try a similar public destination or attraction. Your other filters stay unchanged.")}</p><div>{suggestions.map(term=><button key={term} type="button" onClick={()=>changeFilter('q',term)} className={styles.suggestionChip}>{term}<span aria-hidden="true"> &rarr;</span></button>)}</div></div>}
      {alternatives.length>0?<><p>{t("None of the published tours match every filter at "+money(budget)+" or less per person. These closest alternatives match the other filters, but are above your budget.",money(budget)+" లేదా అంతకంటే తక్కువ బడ్జెట్‌లో అన్ని ఫిల్టర్లకు సరిపడే టూర్ లేదు. ఈ ఇతర ఎంపికలు మిగతా ఫిల్టర్లకు సరిపోతాయి, కానీ బడ్జెట్ కంటే ఎక్కువ.")}</p><div className={styles.alternativesGrid}>{alternatives.map(tour=><div className={styles.alternative} key={tour.id}><p className={styles.gap}>{t("Above budget by","బడ్జెట్ కంటే ఎక్కువ")} <strong>{money(tour.price-budget)}</strong> {tx("/ person")}</p><PackageCard tour={tour} dateFiltered={Boolean(criteria.date)}/></div>)}</div><div className={styles.emptyActions}><button className="ri-btn ri-btn-primary" type="button" onClick={()=>changeFilter('budget',String(alternatives[0].price))}>{t("Increase budget to","బడ్జెట్ పెంచండి")} {money(alternatives[0].price)}</button><button className="ri-btn ri-btn-outline" type="button" onClick={()=>changeFilter('budget','')}>{tx("Remove budget limit")}</button></div></>:<><p>{tx("Try adjusting one filter at a time to broaden your search. No alternative meeting all of the remaining filters is currently published.")}</p><div className={styles.emptyActions}>{criteria.pickup&&<button className="ri-btn ri-btn-outline" type="button" onClick={()=>changeFilter('pickup','')}>{tx("Try any departure city")}</button>}{criteria.date&&<button className="ri-btn ri-btn-outline" type="button" onClick={()=>changeFilter('date','')}>{tx("Try any demo departure date")}</button>}{criteria.theme&&<button className="ri-btn ri-btn-outline" type="button" onClick={()=>changeFilter('theme','')}>{tx("Try any travel style")}</button>}{criteria.activity&&<button className="ri-btn ri-btn-outline" type="button" onClick={()=>changeFilter('activity','')}>{tx("Try any itinerary activity")}</button>}{criteria.days&&<button className="ri-btn ri-btn-outline" type="button" onClick={()=>changeFilter('days','')}>{tx("Try any duration")}</button>}{criteria.budget&&<button className="ri-btn ri-btn-outline" type="button" onClick={()=>changeFilter('budget','')}>{tx("Remove budget limit")}</button>}<button className="ri-btn ri-btn-primary" type="button" onClick={clear}>{tx("Show all tours")}</button></div></>}
      <p className={styles.readNote}>{tx("All displayed prices are illustrative and exclude unlisted extras. Date matching checks only current ordinary demo seat inventory, not group, hotel, private transfer or real-world availability.")}</p>
    </section>)}
    {result&&(page>1||result.total>result.limit)&&<nav aria-label={tx("Package pages")} className={styles.pagination}><button disabled={page===1} className="ri-btn ri-btn-outline disabled:opacity-50" onClick={()=>movePage(page-1)}>{tx("Previous")}</button><span>{tx("Page")} {page}</span><button disabled={page*result.limit>=result.total} className="ri-btn ri-btn-outline disabled:opacity-50" onClick={()=>movePage(page+1)}>{tx("Next")}</button></nav>}
   <RecentlyViewedTrips/>
 </main></>
}