import type { RequestHandler } from 'express'
import type { Candidate, Plan, Preferences } from '../../../../contracts/planner.js'
import { pool } from '../db.js'
import { limiter } from './security.js'
import { themeTerms,themeMatches } from './catalogueTheme.js'

const day=86400000
const iso=(ms:number)=>new Date(ms).toISOString().slice(0,10)
const bounded=(s:string,max:number)=>/^[1-9]\d{0,8}$/.test(s) && Number(s)<=max
const regions=['','Andhra Pradesh','Telangana','Karnataka','Kerala','Tamil Nadu'] as const
type EvidenceCandidate=Candidate & {theme_matched?:boolean}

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
export const candidateSql=`SELECT c.slug,c.title,c.place,c.destination,p.price,c.currency,c.days,c.pickup,c.exclusions,c.demo,c.region,c.route_stops,c.image_key,c.end_city,
  nullif($9::text,'') AS tier, departure.id AS departure_id, matched.theme_matched,
  CASE WHEN $9='' THEN c.stay ELSE c.tiers->($9::text)->>'stay' END AS stay,
  CASE WHEN $9='' THEN c.meals ELSE c.tiers->($9::text)->>'meals' END AS meals,
  CASE WHEN $9='' THEN c.transport ELSE c.tiers->($9::text)->>'transport' END AS transport
  FROM public_catalog c CROSS JOIN LATERAL (SELECT CASE WHEN $9='' THEN c.price
    WHEN jsonb_typeof(c.tiers->($9::text)->'price')='number' THEN (c.tiers->($9::text)->>'price')::int
    ELSE NULL END AS price) p
  CROSS JOIN LATERAL (SELECT (cardinality($8::text[])=0 OR EXISTS (SELECT FROM unnest($8::text[]) AS t(term) WHERE strpos(lower(concat_ws(' ',c.title,c.place,array_to_string(c.route_stops,' '),c.itinerary::text)),t.term)>0)) AS theme_matched) matched
  LEFT JOIN LATERAL (SELECT d.id FROM public_departures d WHERE $4<>'' AND d.demo AND d.slug=c.slug AND d.date=$4 AND d.remaining >= $5 ORDER BY d.id LIMIT 1) departure ON true
  WHERE c.demo AND c.currency='INR' AND abs(c.days-$1::int)<=$10::int
    AND p.price>0 AND p.price<=$2 AND ($3='' OR c.destination=$3)
    AND ($6='' OR c.region=$6) AND ($7='' OR lower(btrim(c.pickup))=lower($7))
    AND matched.theme_matched
    AND ($4='' OR departure.id IS NOT NULL)
  ORDER BY p.price,abs(c.days-$1::int),c.slug LIMIT 24`
export async function recommend(request:Preferences,rows:EvidenceCandidate[],ranker:TripRanker=rules):Promise<Plan> {
  const eligible=rows.filter(c=>c.demo===true && c.currency==='INR' && Math.abs(c.days-request.days)<=(request.flexibleDays||0) && (!request.tier||c.tier===request.tier) &&
    (!request.destination || c.destination===request.destination) &&
    (!request.region||c.region===request.region) && (!request.pickup||c.pickup.trim().toLowerCase()===request.pickup.toLowerCase()) &&
    (!request.experience||(c.theme_matched??themeMatches(request.experience,[c.title,c.place,...(c.route_stops||[])].join(" ")))) && Number.isSafeInteger(c.price) &&
    c.price>0 && c.price*request.travelers<=request.budget)
  const selected=new Set(await ranker.rank({...request},eligible.map(c=>({...c}))))
  const matches:Plan['matches']=[]
  for (const slug of selected) {
    const item=eligible.find(c=>c.slug===slug)
    if (item) {const {theme_matched:_internal,...publicItem}=item;matches.push({...publicItem,total:item.price*request.travelers})}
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
  const {rows}=await pool.query<EvidenceCandidate>(candidateSql,[days,Math.floor(budget/travelers),destination,date,travelers,region,pickup,experience?themeTerms[experience]:[],tier,flexibleDays])
  res.json(await recommend(input,rows))
}
