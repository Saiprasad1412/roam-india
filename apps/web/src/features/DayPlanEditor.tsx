'use client'
import {useState} from 'react'
import {initialDayPlan,resizeDayPlan,moveDayPlan,routeChoices,itineraryError,type DayPlan} from './customItinerary'
import styles from './CustomItinerary.module.css'

export function CustomItinerary({plan,days,stops,onChange}:{plan:DayPlan[]|null;days:number;stops:string[];onChange:(next:DayPlan[]|null)=>void}){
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
  if(plan.some(day=>day.attractions.length)&&!window.confirm('Remove this day-by-day plan? Your route, dates and services will be kept.'))return
  onChange(null);setNotice('Simple route plan selected.')
 }
 function resize(){
  if(!plan)return
  if(plan.length>days&&!window.confirm('Remove days '+(days+1)+' to '+plan.length+' and their attraction entries? The remaining days will be kept.'))return
  onChange(resizeDayPlan(plan,days,stops));setNotice('Day count updated to '+days+'.')
 }
 return <section className={styles.editor} aria-labelledby="day-plan-heading">
  <div className={styles.heading}><div><p className="ri-eyebrow">Optional itinerary</p><h3 id="day-plan-heading">Plan each day</h3><p>Choose a stop and add up to three places to visit each day. This is your private plan, not a contracted activity or timed route.</p></div><button type="button" aria-expanded={plan!==null} aria-controls={plan?'custom-day-plan':undefined} className="ri-btn ri-btn-outline" onClick={toggle}>{plan?'Use simple route':'Add day-by-day plan'}</button></div>
  <p role="status" className={styles.notice}>{notice}</p>
  {plan&&<div id="custom-day-plan">
   <p className={styles.stats}>{plan.length} of {days} days &bull; {count}/18 attraction entries</p>
   {plan.length!==days&&<div className={styles.warning}><p>Your duration changed. Your existing day entries have been kept. Match them to the new duration when you are ready.</p><button type="button" className="ri-btn ri-btn-outline" onClick={resize} disabled={!Number.isInteger(days)||days<1||days>14}>{plan.length>days?'Remove trailing '+(plan.length-days)+' day(s)':'Add '+(days-plan.length)+' missing day(s)'}</button></div>}
   <ol className={styles.days}>{plan.map((day,index)=>{
    const stopValid=choices.includes(day.stop)
    return <li key={index} className={styles.day}>
     <div className={styles.dayHead}><span className={styles.dayNumber}>Day {index+1}</span><div className={styles.move}><button type="button" aria-label={'Move day '+(index+1)+' earlier'} disabled={index===0} onClick={()=>{onChange(moveDayPlan(plan,index,-1));setNotice('Day moved to position '+index+'.')}}>&uarr;</button><button type="button" aria-label={'Move day '+(index+1)+' later'} disabled={index===plan.length-1} onClick={()=>{onChange(moveDayPlan(plan,index,1));setNotice('Day moved to position '+(index+2)+'.')}}>&darr;</button></div></div>
     <label>Overnight or visiting stop<select aria-invalid={!stopValid||undefined} value={stopValid?day.stop:''} onChange={event=>update(index,{stop:event.target.value})}><option value="">Choose a stop</option>{choices.map(stop=><option key={stop} value={stop}>{stop}</option>)}</select></label>
     {!stopValid&&<p className={styles.warningText}>{day.stop?'Previous stop: '+day.stop+'. ':''}Choose one of the current route stops. Your attraction entries are still here.</p>}
     <div className={styles.attractions}>{day.attractions.map((attraction,i)=><div className={styles.attraction} key={i}><label>Attraction {i+1}<input type="text" value={attraction} placeholder="e.g. a viewpoint or museum" maxLength={80} onChange={event=>update(index,{attractions:day.attractions.map((old,j)=>j===i?event.target.value:old)})}/></label><button type="button" aria-label={'Remove Day '+(index+1)+' attraction '+(i+1)} onClick={()=>update(index,{attractions:day.attractions.filter((_,j)=>j!==i)})}>Remove</button></div>)}</div>
     <button type="button" className={styles.add} disabled={day.attractions.length>=3||count>=18} onClick={()=>update(index,{attractions:[...day.attractions,'']})}>+ Add attraction</button>
    </li>
   })}</ol>
   {invalid&&<p className={styles.warningText} role="status">{invalid}</p>}
   <p className={styles.disclosure}>Opening times, road distances and whether activities are feasible together must be checked independently. No admission or service is reserved by this plan.</p>
  </div>}
 </section>
}
export function DayPlanSummary({plan}:{plan:readonly DayPlan[]}){
 return <section className={styles.review}><h3>Your day-by-day plan</h3><ol>{plan.map((day,index)=><li key={index}><strong>Day {index+1}: {day.stop}</strong>{day.attractions.length>0?<ul>{day.attractions.map((text,i)=><li key={i}>{text}</li>)}</ul>:<p>Free time / activities to be decided.</p>}</li>)}</ol><p className={styles.disclosure}>Personal itinerary preferences only. No timed or contracted arrangements.</p></section>
}
