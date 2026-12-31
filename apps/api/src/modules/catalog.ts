import { Router } from 'express'
import { pool } from '../db.js'
import type { Tour, CatalogPage } from '../../../../contracts/catalog.js'

const orders = new Map([
  ['', 'position_no'], ['low','price'], ['high','price DESC'], ['short','days'], ['long','days DESC'],
])
const validSlug = (s:string)=>s.length<=80 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)
const keys = ['destination','q','region','days','budget','sort','page','limit','view']
const integer = (value:string, max:number) => /^[1-9]\d{0,8}$/.test(value) && Number(value)<=max

export function parseQuery(input:Record<string,unknown>) {
  if (Object.entries(input).some(([key,value]) => !keys.includes(key) || typeof value !== 'string')) return
  const {destination='',q='',region='',days='',budget='',sort='',page='1',limit='6',view=''} = input as Record<string,string>
  const order = orders.get(sort)
  if (!['','cards','compare'].includes(view) || (destination && !validSlug(destination)) || !order || q.length>100 || /[\u0000-\u001f]/.test(q) ||
      !['','Kerala','Andhra Pradesh','Telangana','Karnataka','Tamil Nadu'].includes(region) ||
      (days && !integer(days,365)) || (budget && !integer(budget,999999999)) ||
      !integer(page,10000) || !integer(limit,24)) return
  return {destination,words:q.trim().split(/\s+/).filter(Boolean), region, days:Number(days)||null,
    budget:Number(budget)||null, order, page:Number(page), limit:Number(limit),view}
}

const fields = 'id,slug,region,destination,place,title,days,price,currency,demo,operator_name,pickup,includes,exclusions,stay,meals,transport,guide,route_stops,end_city,itinerary,price_basis,tiers,image_key'

export function listing(input:Record<string,unknown>) {
  const query = parseQuery(input)
  if (!query) return
  const {words,region,days,budget,order,page,limit,view} = query
  // Card requests omit large itinerary/tier payloads. Comparison retains route/offer facts but omits detailed plan internals.
  const projection=view==='cards'?fields.split(',').filter(f=>f!=='itinerary'&&f!=='tiers').join(','):view==='compare'?fields.split(',').filter(f=>f!=='tiers').join(',')+",coalesce((SELECT jsonb_object_agg(name,offer-'plan_details') FROM jsonb_each(coalesce(tiers,'{}'::jsonb)) AS t(name,offer)),'{}'::jsonb) AS tiers":fields
  // Only fixed SQL fragments from orders enter the statement.
  const text = `WITH filtered AS (
    SELECT * FROM public_catalog c WHERE ($1='' OR region=$1) AND ($7='' OR destination=$7)
      AND ($2::int IS NULL OR days=$2) AND ($3::int IS NULL OR price<=$3)
      AND NOT EXISTS (
        SELECT FROM unnest($4::text[]) AS w(term)
        WHERE strpos(lower(concat_ws(' ',region,place,aliases,title,pickup,end_city,array_to_string(route_stops,' '))),lower(w.term))=0
      )
  ), slice AS (
    SELECT ${projection},position_no FROM filtered ORDER BY ${order},slug LIMIT $5 OFFSET $6
  )
  SELECT (SELECT count(*)::int FROM filtered) AS total,
    coalesce(jsonb_agg(to_jsonb(slice)-'position_no' ORDER BY ${order},slug),'[]'::jsonb) AS items
    FROM slice`
  return {text,values:[region,days,budget,words,limit,(page-1)*limit,query.destination],page,limit}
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
