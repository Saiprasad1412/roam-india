'use client'
import {useLocale} from '@/lib/locale'
import {privateText} from './privateLocale'
import {useState} from 'react'
import {initialDayPlan,resizeDayPlan,moveDayPlan,routeChoices,itineraryError,type DayPlan} from './customItinerary'
import styles from './CustomItinerary.module.css'
import {tripDayDate} from './customPreferences'

export function CustomItinerary({plan,days,stops,date,onChange}:{plan:DayPlan[]|null;days:number;stops:string[];date?:string;onChange:(next:DayPlan[]|null)=>void}){
 const {locale,t}=useLocale();const tx=(english:string)=>privateText(locale,english)
 const [notice,setNotice]=useState('')
 const choices=routeChoices(stops)
 const count=plan?.reduce((n,day)=>n+day.attractions.length,0)??0
 const invalid=plan?itineraryError(plan,days,stops):''
 function update(index:number,change:Partial<DayPlan>){
  if(plan)onChange(plan.map((day,i)=>i===index?{...day,...change}:day))
  setNotice('')
 }
 function toggle(){
  if(plan===null){onChange(initialDayPlan(days,stops));setNotice('Day-by-day editing enabled.');return}
  if(plan.some(day=>day.attractions.length)&&!window.confirm(t('Remove this day-by-day plan? Your route, dates and services will be kept.','రోజువారీ ప్రణాళిక తొలగించాలా? మీ మార్గం, తేదీలు, సేవలు అలాగే ఉంటాయి.')))return
  onChange(null);setNotice('Simple route plan selected.')
 }
 function resize(){
  if(!plan)return
  if(plan.length>days&&!window.confirm(t('Remove days '+(days+1)+' to '+plan.length+' and their attraction entries? The remaining days will be kept.',(days+1)+' నుండి '+plan.length+' రోజుల వివరాలు తొలగించాలా? మిగిలిన రోజులు అలాగే ఉంటాయి.')))return
  onChange(resizeDayPlan(plan,days,stops));setNotice('Day count updated to '+days+'.')
 }
 return <section lang={locale} className={styles.editor} aria-labelledby="day-plan-heading">
  <div className={styles.heading}><div><p className="ri-eyebrow">{tx("Optional itinerary")}</p><h3 id="day-plan-heading">{tx("Plan each day")}</h3><p>{tx("Choose a stop and add up to three places to visit each day. This is your private plan, not a contracted activity or timed route.")}</p></div><button type="button" aria-expanded={plan!==null} aria-controls={plan?'custom-day-plan':undefined} className="ri-btn ri-btn-outline" onClick={toggle}>{tx(plan?'Use simple route':'Add day-by-day plan')}</button></div>
  <p role="status" className={styles.notice}>{tx(notice)}</p>
  {plan&&<div id="custom-day-plan">
   <p className={styles.stats}>{plan.length}/{days} {tx("days")} &bull; {count}/18 {t("attraction entries","సందర్శన స్థలాలు")}</p>
   {plan.length!==days&&<div className={styles.warning}><p>{tx("Your duration changed. Your existing day entries have been kept. Match them to the new duration when you are ready.")}</p><button type="button" className="ri-btn ri-btn-outline" onClick={resize} disabled={!Number.isInteger(days)||days<1||days>14}>{plan.length>days?t('Remove trailing '+(plan.length-days)+' day(s)',(plan.length-days)+' చివరి రోజులు తొలగించండి'):t('Add '+(days-plan.length)+' missing day(s)',(days-plan.length)+' మిగిలిన రోజులు జోడించండి')}</button></div>}
   <ol className={styles.days}>{plan.map((day,index)=>{
    const stopValid=choices.includes(day.stop)
    return <li key={index} className={styles.day}>
     <div className={styles.dayHead}><span className={styles.dayNumber}>{tx("Day")} {index+1}{date&&tripDayDate(date,index)?" · "+tripDayDate(date,index):""}</span><div className={styles.move}><button type="button" aria-label={t('Move day '+(index+1)+' earlier',(index+1)+' రోజును ముందుకు మార్చండి')} disabled={index===0} onClick={()=>{onChange(moveDayPlan(plan,index,-1));setNotice('Day moved to position '+index+'.')}}>&uarr;</button><button type="button" aria-label={t('Move day '+(index+1)+' later',(index+1)+' రోజును వెనక్కి మార్చండి')} disabled={index===plan.length-1} onClick={()=>{onChange(moveDayPlan(plan,index,1));setNotice('Day moved to position '+(index+2)+'.')}}>&darr;</button></div></div>
     <label>{tx("Overnight or visiting stop")}<select aria-invalid={!stopValid||undefined} value={stopValid?day.stop:''} onChange={event=>update(index,{stop:event.target.value})}><option value="">{tx("Choose a stop")}</option>{choices.map(stop=><option key={stop} value={stop}>{stop}</option>)}</select></label>
     {!stopValid&&<p className={styles.warningText}>{day.stop?'Previous stop: '+day.stop+'. ':''}{tx("Choose one of the current route stops. Your attraction entries are still here.")}</p>}
     <div className={styles.attractions}>{day.attractions.map((attraction,i)=><div className={styles.attraction} key={i}><label>{tx("Attraction")} {i+1}<input type="text" value={attraction} placeholder={tx("e.g. a viewpoint or museum")} maxLength={80} onChange={event=>update(index,{attractions:day.attractions.map((old,j)=>j===i?event.target.value:old)})}/></label><div className={styles.move}><button type="button" disabled={i===0} aria-label={t("Move attraction earlier","ప్రదేశాన్ని ముందుకు మార్చండి")} onClick={()=>{const values=[...day.attractions];[values[i-1],values[i]]=[values[i],values[i-1]];update(index,{attractions:values})}}>↑</button><button type="button" disabled={i===day.attractions.length-1} aria-label={t("Move attraction later","ప్రదేశాన్ని వెనుకకు మార్చండి")} onClick={()=>{const values=[...day.attractions];[values[i+1],values[i]]=[values[i],values[i+1]];update(index,{attractions:values})}}>↓</button></div><button type="button" aria-label={t('Remove Day '+(index+1)+' attraction '+(i+1),(index+1)+' రోజు '+(i+1)+' సందర్శన స్థలం తొలగించండి')} onClick={()=>update(index,{attractions:day.attractions.filter((_,j)=>j!==i)})}>{tx("Remove")}</button></div>)}</div>
     <button type="button" className={styles.add} disabled={day.attractions.length>=3||count>=18} onClick={()=>update(index,{attractions:[...day.attractions,'']})}>{tx("+ Add attraction")}</button>
    </li>
   })}</ol>
   {invalid&&<p className={styles.warningText} role="status">{tx(invalid)}</p>}
   <p className={styles.disclosure}>{tx("Opening times, road distances and whether activities are feasible together must be checked independently. No admission or service is reserved by this plan.")}</p>
  </div>}
 </section>
}
export function DayPlanSummary({plan,date}:{plan:readonly DayPlan[];date?:string}){
 const {locale,t}=useLocale();const tx=(english:string)=>privateText(locale,english)
 return <section lang={locale} className={styles.review}><h3>{tx("Your day-by-day plan")}</h3><ol>{plan.map((day,index)=><li key={index}><strong>{tx("Day")} {index+1}{date&&tripDayDate(date,index)?" · "+tripDayDate(date,index):""}: {day.stop}</strong>{day.attractions.length>0?<ul>{day.attractions.map((text,i)=><li key={i}>{text}</li>)}</ul>:<p>{tx("Free time / activities to be decided.")}</p>}</li>)}</ol><p className={styles.disclosure}>{tx("Personal itinerary preferences only. No timed or contracted arrangements.")}</p></section>
}
