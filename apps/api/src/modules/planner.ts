import type { RequestHandler } from 'express'
import type { Alternative, Candidate, Plan, Preferences } from '../../../../contracts/planner.js'
import { pool } from '../db.js'
import { limiter } from './security.js'
import { themeTerms,themeMatches } from './catalogueTheme.js'

const day=86400000
const iso=(ms:number)=>new Date(ms).toISOString().slice(0,10)
const bounded=(s:string,max:number)=>/^[1-9]\d{0,8}$/.test(s) && Number(s)<=max
const regions=['','Andhra Pradesh','Telangana','Karnataka','Kerala','Tamil Nadu'] as const
type EvidenceCandidate=Candidate & {theme_matched?:boolean;departure_date?:string|null;departure_remaining?:number|null}

export function preferences(input:Record<string,unknown>,now=Date.now()):Preferences|undefined {
  const keys=['destination','date','budget','days','travelers','region','pickup','experience','tier','flexibleDays','companion']
  if (Object.entries(input).some(([k,v])=>!keys.includes(k) || typeof v!=='string')) return
  const {destination='',date='',budget,days,travelers,region='',pickup='',experience='',tier='',flexibleDays='',companion=''}=input as Record<string,string>
  if(!['','Essential','Comfort','Luxury'].includes(tier)||!['','0','1'].includes(flexibleDays)||!(regions as readonly string[]).includes(region)||!['','coast','nature','heritage','food'].includes(experience)||!['','solo','couple','family','friends'].includes(companion)||pickup.length>100||/[\u0000-\u001f\u007f]/.test(pickup))return
  if ((destination && (destination.length>80 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(destination))) ||
    !bounded(budget,999999999) || !bounded(days,30) || !bounded(travelers,12)) return
  if((companion==='solo'&&Number(travelers)!==1)||(companion==='couple'&&Number(travelers)!==2)||(['family','friends'].includes(companion)&&Number(travelers)<2))return
  const india=now+330*60000
  if (date && (!/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date)) ||
    iso(Date.parse(date))!==date || date<=iso(india) || date>iso(india+365*day))) return
  return {destination,date,budget:Number(budget),days:Number(days),travelers:Number(travelers),region:region as Preferences['region'],pickup:pickup.trim(),experience:experience as Preferences['experience'],tier:tier as Preferences['tier'],...(companion?{companion:companion as Preferences['companion']}:{}),flexibleDays:flexibleDays==='1'?1:0}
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
const candidateBase=`SELECT c.slug,c.title,c.place,c.destination,p.price,c.currency,c.days,c.pickup,c.exclusions,c.demo,c.region,c.route_stops,c.image_key,c.end_city,
  nullif($9::text,'') AS tier, departure.id AS departure_id, departure.date AS departure_date, departure.remaining AS departure_remaining, matched.theme_matched,
  CASE WHEN $9='' THEN c.stay ELSE c.tiers->($9::text)->>'stay' END AS stay,
  CASE WHEN $9='' THEN c.meals ELSE c.tiers->($9::text)->>'meals' END AS meals,
  CASE WHEN $9='' THEN c.transport ELSE c.tiers->($9::text)->>'transport' END AS transport
  FROM public_catalog c CROSS JOIN LATERAL (SELECT CASE WHEN $9='' THEN c.price
    WHEN jsonb_typeof(c.tiers->($9::text)->'price')='number' THEN (c.tiers->($9::text)->>'price')::int
    ELSE NULL END AS price) p
  CROSS JOIN LATERAL (SELECT (cardinality($8::text[])=0 OR EXISTS (SELECT FROM unnest($8::text[]) AS t(term) WHERE strpos(lower(concat_ws(' ',c.title,c.place,array_to_string(c.route_stops,' '),c.itinerary::text)),t.term)>0)) AS theme_matched) matched
  LEFT JOIN LATERAL (SELECT d.id,d.date::text AS date,d.remaining FROM public_departures d WHERE $4<>'' AND d.demo AND d.slug=c.slug AND d.date=$4 AND d.remaining >= $5 ORDER BY d.id LIMIT 1) departure ON true
  WHERE c.demo AND c.currency='INR' AND p.price>0
    AND ($3='' OR c.destination=$3) AND ($7='' OR lower(btrim(c.pickup))=lower($7))
    AND matched.theme_matched AND ($4='' OR departure.id IS NOT NULL)`
export const candidateSql=candidateBase+`
    AND abs(c.days-$1::int)<=$10::int AND p.price<=$2 AND ($6='' OR c.region=$6)
  ORDER BY p.price,abs(c.days-$1::int),c.slug LIMIT 24`
// Only one constraint may change. Alternative-region is possible only for an
// explicitly selected experience with no particular destination. Group budget cap
// is passed separately to avoid per-person rounding errors.
const sameRegion="($6='' OR c.region=$6)"
const sameLength="abs(c.days-$1::int)<=$10::int"
const sameBudget="p.price<=$2"
const budgetOnly=`(${sameRegion} AND ${sameLength} AND p.price>$2 AND p.price::bigint*$5<=$11::bigint)`
const durationOnly=`(${sameRegion} AND c.days BETWEEN 1 AND 30 AND abs(c.days-$1::int)=$10::int+1 AND ${sameBudget} AND ($3<>'' OR $6<>'' OR cardinality($8::text[])>0))`
const regionOnly=`($3='' AND $6<>'' AND c.region<>$6 AND cardinality($8::text[])>0 AND ${sameLength} AND ${sameBudget})`
export const alternativeSql=candidateBase+`
 AND (${budgetOnly} OR ${durationOnly} OR ${regionOnly})
 ORDER BY CASE WHEN ${regionOnly} THEN 2 WHEN ${durationOnly} THEN 1 ELSE 0 END,
   CASE WHEN ${budgetOnly} THEN p.price ELSE abs(c.days-$1::int) END,p.price,c.slug LIMIT 24`
export const alternativeBudgetCap=(request:Preferences)=>request.budget+Math.min(3000,Math.floor(request.budget*.2))
function hardMatch(request:Preferences,c:EvidenceCandidate){
 return c.demo===true && c.currency==='INR' && Number.isSafeInteger(c.days) && c.days>=1 && c.days<=30 &&
  (!request.tier||c.tier===request.tier) && (!request.destination||c.destination===request.destination) &&
  (!request.pickup||c.pickup.trim().toLowerCase()===request.pickup.toLowerCase()) &&
  (!request.experience||(c.theme_matched??themeMatches(request.experience,[c.title,c.place,...(c.route_stops||[])].join(" ")))) &&
  Number.isSafeInteger(c.price)&&c.price>0&&Number.isSafeInteger(c.price*request.travelers) &&
  (!request.date||Boolean(c.departure_id&&c.departure_date===request.date&&Number.isInteger(c.departure_remaining)&&c.departure_remaining!>=request.travelers))
}
function publicCandidate(c:EvidenceCandidate){const {theme_matched,departure_date,departure_remaining,...item}=c;return item}
export function recommendAlternatives(request:Preferences,rows:EvidenceCandidate[]):Alternative[]{
 const maxDays=request.flexibleDays||0
 const ranked:Alternative[]=[]
 for(const c of rows){
  if(!hardMatch(request,c))continue
  const total=c.price*request.travelers,dayDifference=c.days-request.days,budgetOver=Math.max(0,total-request.budget)
  const regionChanged=Boolean(request.region&&c.region!==request.region)
  const durationChanged=Math.abs(dayDifference)>maxDays
  const changes=[budgetOver>0,durationChanged,regionChanged].filter(Boolean).length
  if(changes!==1)continue
  if(budgetOver>0&&total>alternativeBudgetCap(request))continue
  if(durationChanged&&(Math.abs(dayDifference)!==maxDays+1||!(request.destination||request.region||request.experience)))continue
  if(regionChanged&&(request.destination||!request.experience||!c.region))continue
  ranked.push({...publicCandidate(c),total,dayDifference,budgetOver,relaxed:budgetOver?'budget':durationChanged?'duration':'region',departureDate:request.date||null})
 }
 const priority={budget:0,duration:1,region:2}
 const ordered=ranked.sort((a,b)=>priority[a.relaxed]-priority[b.relaxed]||(a.relaxed==='duration'?Math.abs(a.dayDifference)-Math.abs(b.dayDifference):a.budgetOver-b.budgetOver)||a.total-b.total||(a.slug<b.slug?-1:a.slug>b.slug?1:0))
 return [...new Map(ordered.map(c=>[c.slug,c])).values()].slice(0,3)
}
export async function recommend(request:Preferences,rows:EvidenceCandidate[],ranker:TripRanker=rules):Promise<Plan> {
  const eligible=rows.filter(c=>hardMatch(request,c)&&Math.abs(c.days-request.days)<=(request.flexibleDays||0)&&(!request.region||c.region===request.region)&&c.price*request.travelers<=request.budget)
  const selected=new Set(await ranker.rank({...request},eligible.map(c=>({...c}))))
  const matches:Plan['matches']=[]
  for (const slug of selected) {
    const item=eligible.find(c=>c.slug===slug)
    if (item) {matches.push({...publicCandidate(item),total:item.price*request.travelers})}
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
  const {days,budget,travelers,destination,date,region='',pickup='',experience='',tier='',flexibleDays=0}=input
  const values=[days,Math.floor(budget/travelers),destination,date,travelers,region,pickup,experience?themeTerms[experience]:[],tier,flexibleDays]
  const {rows}=await pool.query<EvidenceCandidate>(candidateSql,values)
  const plan=await recommend(input,rows)
  if(!plan.matches.length){const near=await pool.query<EvidenceCandidate>(alternativeSql,[...values,alternativeBudgetCap(input)]);plan.alternatives=recommendAlternatives(input,near.rows)}else plan.alternatives=[]
  res.json(plan)
}
