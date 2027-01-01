import { Router } from 'express'
import { pool } from '../db.js'
import type { Tour, CatalogPage } from '../../../../contracts/catalog.js'

const orders = new Map([
  ['', 'position_no'], ['low','price'], ['high','price DESC'], ['short','days'], ['long','days DESC'],
])
const validSlug = (s:string)=>s.length<=80 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)
const themeTerms={coast:['backwater','beach','coast','boat','canal','lake','gokarna','murudeshwar','udupi','rameswaram','malpe','dhanushkodi'],nature:['valley','coffee estate','tea plantation','tea garden','hills','forest','waterfall','caves','periyar','thekkady','kodaikanal','coorg','madikeri','munnar','araku'],heritage:['temple','heritage','fort','palace','charminar','history','memorial','monastery','mosque','masjid','hanamkonda','rameswaram','madurai','mysuru'],food:['food trail','food walk','food tasting','tasting tour','coffee estate','coffee museum','coffee plantation','tea estate','tea museum','spice garden','street food']} as const
export type CatalogueTheme=keyof typeof themeTerms
const activityEvidence={hike:['weather-permitting local guided hike','guide-led short hike and scenic viewpoints'],canoe:['guided canoe itinerary subject to weather']} as const
export type CatalogueActivity=keyof typeof activityEvidence
const keys = ['destination','q','region','days','budget','sort','page','limit','view','pickup','date','flex','theme','activity']
const integer = (value:string, max:number) => /^[1-9]\d{0,8}$/.test(value) && Number(value)<=max

export function ordinaryDepartureDate(value:string,now=Date.now()){
  if(!value)return true
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||!Number.isFinite(Date.parse(value))||new Date(value).toISOString().slice(0,10)!==value)return false
  const india=now+330*60000
  const iso=(ms:number)=>new Date(ms).toISOString().slice(0,10)
  return value>iso(india)&&value<=iso(india+365*86400000)
}
export function parseQuery(input:Record<string,unknown>,now=Date.now()) {
  if (Object.entries(input).some(([key,value]) => !keys.includes(key) || typeof value !== 'string')) return
  const {destination='',q='',region='',days='',budget='',sort='',page='1',limit='6',view='',pickup='',date='',flex='',theme='',activity=''} = input as Record<string,string>
  const order = orders.get(sort)
  if(theme&&!Object.prototype.hasOwnProperty.call(themeTerms,theme))return
  if(activity&&!Object.prototype.hasOwnProperty.call(activityEvidence,activity))return
  if(!ordinaryDepartureDate(date,now)||!['','0','3'].includes(flex)||(!date&&flex==='3'))return
  if (!['','cards','compare'].includes(view) || (destination && !validSlug(destination)) || !order || q.length>100 || pickup.length>100 || /[\u0000-\u001f]/.test(q) || /[\u0000-\u001f]/.test(pickup) ||
      !['','Kerala','Andhra Pradesh','Telangana','Karnataka','Tamil Nadu'].includes(region) ||
      (days && days!=='long-weekend' && !integer(days,365)) || (budget && !integer(budget,999999999)) ||
      !integer(page,10000) || !integer(limit,24)) return
  return {destination,words:q.trim().split(/\s+/).filter(Boolean), region, days:Number(days)||null,longWeekend:days==='long-weekend',
    budget:Number(budget)||null, order, page:Number(page), limit:Number(limit),view,pickup:pickup.trim(),date:date||null,flex:date&&flex==='3'?3:0,theme:theme as CatalogueTheme|'',activity:activity as CatalogueActivity|''}
}

const fields = 'id,slug,region,destination,place,title,days,price,currency,demo,operator_name,pickup,includes,exclusions,stay,meals,transport,guide,route_stops,end_city,itinerary,price_basis,tiers,image_key'

export function listing(input:Record<string,unknown>) {
  const query = parseQuery(input)
  if (!query) return
  const {words,region,days,budget,order,page,limit,view} = query
  const useDepartures=view==='cards'||query.date!==null
  // One set-based scan of ordinary public demo departures (excludes group batches, past dates and exhausted seats).
  const departureCTE=useDepartures? "open_departures AS (SELECT DISTINCT ON (slug) slug,id,date,remaining FROM public_departures WHERE demo AND remaining>0 AND ($9::date IS NULL OR date::date BETWEEN $9::date-$10::int AND $9::date+$10::int) ORDER BY slug,date,id), ":''
  const departureJoin=useDepartures?' LEFT JOIN open_departures d ON d.slug=c.slug':''
  const departureProjection=view==='cards'?",CASE WHEN d.id IS NULL THEN NULL ELSE jsonb_build_object('id',d.id,'date',d.date,'remaining',d.remaining) END AS next_departure":''
  const themeParameter=useDepartures?'$11':'$9'
  // A descriptive experience theme, not a promise of activity availability or suitability.
  const themePredicate=query.theme?` AND EXISTS (SELECT FROM unnest(${themeParameter}::text[]) AS t(term) WHERE strpos(lower(concat_ws(' ',c.title,c.place,array_to_string(c.route_stops,' '),c.itinerary::text)),t.term)>0)`:''
  const activityParameter='$'+((useDepartures?11:9)+(query.theme?1:0))
  const activityPredicate=query.activity?` AND EXISTS (SELECT FROM jsonb_array_elements(c.itinerary) AS day(item) CROSS JOIN LATERAL jsonb_array_elements_text(CASE WHEN jsonb_typeof(day.item->'activities')='array' THEN day.item->'activities' ELSE '[]'::jsonb END) AS a(text) WHERE lower(btrim(a.text))=ANY(${activityParameter}::text[]))`:''
  const durationPredicate=query.longWeekend?' AND c.days BETWEEN 3 AND 4':''
  const departurePredicate=useDepartures?" AND ($9::date IS NULL OR d.id IS NOT NULL)":''
  // Card requests omit large itinerary/tier payloads. Comparison retains route/offer facts but omits detailed plan internals.
  const projection=view==='cards'?fields.split(',').filter(f=>f!=='itinerary'&&f!=='tiers').join(',')+',next_departure':view==='compare'?fields.split(',').filter(f=>f!=='tiers').join(',')+",coalesce((SELECT jsonb_object_agg(name,offer-'plan_details') FROM jsonb_each(coalesce(tiers,'{}'::jsonb)) AS t(name,offer)),'{}'::jsonb) AS tiers":fields
  // Only fixed SQL fragments from orders enter the statement. Query words search the actual
  // published itinerary; the compact cards response never includes itinerary/tier bodies.
  const cardsExtras=view==='cards'? `,
    (SELECT coalesce(jsonb_agg(to_jsonb(a)-'position_no' ORDER BY a.price,a.slug),'[]'::jsonb)
      FROM (SELECT ${projection},position_no FROM matched
        WHERE $3::int IS NOT NULL AND price>$3 AND NOT EXISTS(SELECT 1 FROM filtered)
        ORDER BY price,slug LIMIT 3) a) AS "budgetAlternatives",
    (SELECT coalesce(jsonb_agg(pickup ORDER BY pickup),'[]'::jsonb)
      FROM (SELECT DISTINCT pickup FROM public_catalog WHERE pickup IS NOT NULL AND btrim(pickup)<>'') cities) AS "departureCities"`:''
  const text = `WITH ${departureCTE}matched AS (
    SELECT c.*${departureProjection} FROM public_catalog c${departureJoin} WHERE ($1='' OR region=$1) AND ($7='' OR destination=$7)
      AND ($2::int IS NULL OR days=$2)${durationPredicate} AND ($8='' OR lower(btrim(c.pickup))=lower($8))
      ${departurePredicate}${themePredicate}${activityPredicate} AND NOT EXISTS (
        SELECT FROM unnest($4::text[]) AS w(term)
        WHERE strpos(lower(concat_ws(' ',region,place,aliases,title,pickup,end_city,array_to_string(route_stops,' '),c.itinerary::text)),lower(w.term))=0
      )
  ), filtered AS (
    SELECT * FROM matched WHERE ($3::int IS NULL OR price<=$3)
  ), slice AS (
    SELECT ${projection},position_no FROM filtered ORDER BY ${order},slug LIMIT $5 OFFSET $6
  )
  SELECT (SELECT count(*)::int FROM filtered) AS total,
    coalesce(jsonb_agg(to_jsonb(slice)-'position_no' ORDER BY ${order},slug),'[]'::jsonb) AS items${cardsExtras}
    FROM slice`
  return {text,values:[region,days,budget,words,limit,(page-1)*limit,query.destination,query.pickup,...(useDepartures?[query.date,query.flex]:[]),...(query.theme?[themeTerms[query.theme]]:[]),...(query.activity?[activityEvidence[query.activity]]:[])],page,limit}
}
export const catalog = Router()
catalog.get('/',async (req,res) => {
  const sql = listing(req.query)
  if (!sql) { res.sendStatus(400); return }
  if (!pool) { res.sendStatus(503); return }
  const {text,values,page,limit} = sql
  const {rows} = await pool.query<Pick<CatalogPage,'items'|'total'>>(text,values)
  res.json({...rows[0],page,limit} satisfies CatalogPage)
})

catalog.get('/:slug',async (req,res) => {
  const {slug} = req.params
  if (slug.length>80 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) { res.sendStatus(404); return }
  if (!pool) { res.sendStatus(503); return }
  const {rows} = await pool.query<Tour>(`SELECT ${fields} FROM public_catalog WHERE slug=$1`,[slug])
  if (!rows.length) { res.sendStatus(404); return }
  res.json(rows[0])
})


export const destinations = Router()
const summary = `SELECT destination AS slug,region,place,count(*)::int AS packages,
  min(price) AS minimum, 'INR' AS currency, true AS demo FROM public_catalog`
const grouping = ' GROUP BY destination,region,place'

destinations.get('/',async (req,res)=>{
  const {page='1',limit='12'} = req.query
  if (Object.keys(req.query).some(k=>k!=='page' && k!=='limit') ||
      typeof page!=='string' || typeof limit!=='string' || !integer(page,10000) || !integer(limit,24)) {
    res.sendStatus(400); return
  }
  if (!pool) { res.sendStatus(503); return }
  const {rows} = await pool.query(summary+grouping+' ORDER BY min(position_no),destination LIMIT $1 OFFSET $2',
    [Number(limit)+1,(Number(page)-1)*Number(limit)])
  res.json({items:rows.slice(0,Number(limit)),more:rows.length>Number(limit)})
})

destinations.get('/:slug',async (req,res)=>{
  if (!validSlug(req.params.slug)) { res.sendStatus(404); return }
  if (Object.keys(req.query).length) { res.sendStatus(400); return }
  if (!pool) { res.sendStatus(503); return }
  const {rows} = await pool.query(summary+' WHERE destination=$1'+grouping,[req.params.slug])
  if (!rows.length) { res.sendStatus(404); return }
  res.json(rows[0])
})
