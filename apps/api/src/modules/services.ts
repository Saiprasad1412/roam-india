import { Router } from 'express'
import { pool } from '../db.js'
import type { Service, ServicePage } from '../../../../contracts/services.js'

const slug = (v:string)=>v.length<=80 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v)
const integer = (v:string,max:number)=>/^[1-9]\d{0,9}$/.test(v) && Number(v)<=max

export function serviceFilters(input:Record<string,unknown>) {
  const keys = ['type','destination','q','budget','page','limit']
  if (Object.entries(input).some(([k,v])=>!keys.includes(k) || typeof v!=='string')) return
  const {type='',destination='',q='',budget='',page='1',limit='6'} = input as Record<string,string>
  if (!['','hotels','restaurants','transport','guides'].includes(type) ||
      (destination && !slug(destination)) || q.length>100 || /[\x00-\x1f]/.test(q) ||
      (budget && (!type || !integer(budget,2147483647))) ||
      !integer(page,10000) || !integer(limit,24)) return
  return {type,destination,q:q.trim(),budget:budget?Number(budget):null,page:Number(page),limit:Number(limit)}
}

export const services = Router()
services.get('/',async (req,res)=>{
  const filters = serviceFilters(req.query)
  if (!filters) { res.sendStatus(400); return }
  if (!pool) { res.sendStatus(503); return }
  const {type,destination,q,budget,page,limit} = filters
  const {rows} = await pool.query<Service>(
    `SELECT * FROM public_services WHERE ($1='' OR kind=$1)
      AND ($2='' OR destination=$2) AND ($3::int IS NULL OR price<=$3)
      AND NOT EXISTS (SELECT FROM unnest($4::text[]) w(term)
        WHERE strpos(lower(concat_ws(' ',label,kind,place,region,locality,summary)),lower(w.term))=0)
      ORDER BY kind,slug LIMIT $5 OFFSET $6`,
    [type,destination,budget,q.split(/\s+/),limit+1,(page-1)*limit])
  const options = await pool.query<ServicePage['destinations'][number]>(
    'SELECT DISTINCT destination,place FROM public_services ORDER BY place,destination LIMIT 501')
  if (options.rows.length>500) { res.sendStatus(503); return }
  res.json({items:rows.slice(0,limit),more:rows.length>limit,page,limit,destinations:options.rows} satisfies ServicePage)
})

services.get('/:slug',async (req,res)=>{
  if (!slug(req.params.slug)) { res.sendStatus(404); return }
  if (Object.keys(req.query).length) { res.sendStatus(400); return }
  if (!pool) { res.sendStatus(503); return }
  const {rows} = await pool.query<Service>('SELECT * FROM public_services WHERE slug=$1',[req.params.slug])
  if (!rows.length) { res.sendStatus(404); return }
  res.json(rows[0])
})
