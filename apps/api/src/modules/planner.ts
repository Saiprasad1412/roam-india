import type { RequestHandler } from 'express'
import type { Candidate, Plan, Preferences } from '../../../../contracts/planner.js'
import { pool } from '../db.js'
import { limiter } from './security.js'

const day=86400000
const iso=(ms:number)=>new Date(ms).toISOString().slice(0,10)
const bounded=(s:string,max:number)=>/^[1-9]\d{0,8}$/.test(s) && Number(s)<=max

export function preferences(input:Record<string,unknown>,now=Date.now()):Preferences|undefined {
  const keys=['destination','date','budget','days','travelers']
  if (Object.entries(input).some(([k,v])=>!keys.includes(k) || typeof v!=='string')) return
  const {destination='',date='',budget,days,travelers}=input as Record<string,string>
  if ((destination && (destination.length>80 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(destination))) ||
    !bounded(budget,999999999) || !bounded(days,30) || !bounded(travelers,12)) return
  const india=now+330*60000
  if (date && (!/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date)) ||
    iso(Date.parse(date))!==date || date<=iso(india) || date>iso(india+365*day))) return
  return {destination,date,budget:Number(budget),days:Number(days),travelers:Number(travelers)}
}

export interface TripRanker {
  rank(request:Readonly<Preferences>,options:readonly Readonly<Candidate>[]):Promise<readonly string[]>
}
const rules:TripRanker={
  async rank(_,options) {
    return [...options].sort((a,b)=>a.price-b.price || (a.slug<b.slug?-1:a.slug>b.slug?1:0)).map(x=>x.slug)
  }
}

// The public views enforce publication, operator and destination visibility.
export const candidateSql=`SELECT c.slug,c.title,c.place,c.destination,c.price,c.currency,c.days,c.pickup,c.exclusions,c.demo
  FROM public_catalog c WHERE c.demo AND c.currency='INR' AND c.days=$1
    AND c.price<=$2 AND ($3='' OR c.destination=$3)
    AND ($4='' OR EXISTS(SELECT FROM public_departures d
      WHERE d.demo AND d.slug=c.slug AND d.date=$4 AND d.remaining >= $5))
  ORDER BY c.price,c.slug LIMIT 24`

export async function recommend(request:Preferences,rows:Candidate[],ranker:TripRanker=rules):Promise<Plan> {
  const eligible=rows.filter(c=>c.demo===true && c.currency==='INR' && c.days===request.days &&
    (!request.destination || c.destination===request.destination) && Number.isSafeInteger(c.price) &&
    c.price>0 && c.price*request.travelers<=request.budget)
  const selected=new Set(await ranker.rank({...request},eligible.map(c=>({...c}))))
  const matches:Plan['matches']=[]
  for (const slug of selected) {
    const item=eligible.find(c=>c.slug===slug)
    if (item) matches.push({...item,total:item.price*request.travelers})
    if (matches.length===3) break
  }
  return {mode:'local-rules',preferences:request,matches}
}

const allow=limiter(30)
export const planTrips:RequestHandler=async(req,res)=>{
  if (!allow()) {res.set('Retry-After','60').sendStatus(429);return}
  const input=preferences(req.query)
  if (!input) {res.sendStatus(400);return}
  if (!pool) {res.sendStatus(503);return}
  const {days,budget,travelers,destination,date}=input
  const {rows}=await pool.query<Candidate>(candidateSql,[days,Math.floor(budget/travelers),destination,date,travelers])
  res.json(await recommend(input,rows))
}
