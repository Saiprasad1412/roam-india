export type DayPlan={stop:string;attractions:string[]}
const control=/[\u0000-\u001f\u007f]/
export const routeChoices=(stops:readonly string[])=>[...new Set(stops.map(s=>s.trim()).filter(Boolean))]
export function initialDayPlan(days:number,stops:readonly string[]):DayPlan[]{
 if(!Number.isInteger(days)||days<1||days>14)return []
 const choices=routeChoices(stops)
 return Array.from({length:days},(_,i)=>({stop:choices[Math.min(i,choices.length-1)]??'',attractions:[]}))
}
export function resizeDayPlan(plan:readonly DayPlan[],days:number,stops:readonly string[]):DayPlan[]{
 if(!Number.isInteger(days)||days<1||days>14)return [...plan]
 const defaults=initialDayPlan(days,stops)
 return [...plan.slice(0,days),...defaults.slice(plan.length)]
}
export function moveDayPlan(plan:readonly DayPlan[],index:number,delta:number):DayPlan[]{
 const target=index+delta
 if(!Number.isInteger(index)||!Number.isInteger(target)||index<0||target<0||index>=plan.length||target>=plan.length)return [...plan]
 const next=[...plan];[next[index],next[target]]=[next[target],next[index]]
 return next
}
export function itineraryError(plan:readonly DayPlan[]|null,days:number,stops:readonly string[]):string{
 if(plan===null)return ''
 if(!Number.isInteger(days)||days<1||days>14||plan.length!==days)return 'Match your day plan to the trip duration before continuing.'
 const allowed=routeChoices(stops)
 let total=0
 for(let i=0;i<plan.length;i++){
  const day=plan[i],label='Day '+(i+1)
  if(!allowed.includes(day.stop))return label+': choose a stop from your current route.'
  if(day.attractions.length>3)return label+': include at most 3 attractions.'
  const values=day.attractions.map(text=>text.trim())
  if(day.attractions.some(text=>control.test(text))||values.some(text=>!text||text.length>80))return label+': fill or remove each attraction (1-80 characters).'
  if(new Set(values.map(text=>text.toLowerCase())).size!==values.length)return label+': remove repeated attractions.'
  total+=values.length
 }
 return total>18?'Choose no more than 18 attractions across the whole trip.':''
}
export function normalizeDayPlan(plan:readonly DayPlan[]|null):DayPlan[]|null{
 return plan?.map(day=>({stop:day.stop,attractions:day.attractions.map(text=>text.trim())}))??null
}

export function tripPlanFitsRequest(plan:unknown,action:'create'|'update'):boolean{
 return new TextEncoder().encode(JSON.stringify({action,plan})).byteLength<=4000
}
