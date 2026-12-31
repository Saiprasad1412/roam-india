import type { PoolClient } from 'pg'
import type { RequestHandler } from 'express'
import type { Departure, Hold } from '../../../../contracts/holds.js'
import { pool } from '../db.js'

const uuid = (v:unknown):v is string => typeof v==='string' &&
  /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(v)

export function parseHold(body:unknown) {
  if (!body || typeof body!=='object' || Array.isArray(body)) return
  const {action,id,key,seats} = body as Record<string,unknown>
  const size = Object.keys(body).length
  if (!uuid(id)) return
  if (action==='release' && size===2) return {action,id,seats:null,key:null}
  if (action==='create' && size===4 && uuid(key) && typeof seats==='number' &&
      Number.isInteger(seats) && seats>=1 && seats<=12) return {action,id,seats,key}
}

export const departures:RequestHandler = async (req,res)=>{
  res.set('Cache-Control','no-store')
  const slug = req.params.slug
  if (typeof slug!=='string' || slug.length>80 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
    res.sendStatus(404); return
  }
  if (Object.keys(req.query).length) {res.sendStatus(400); return}
  if (!pool) {res.sendStatus(503); return}
  const {rows} = await pool.query<Departure>(
    'SELECT id,slug,date,remaining,demo FROM public_departures WHERE slug=$1 ORDER BY date LIMIT 60',[slug])
  res.json(rows)
}

export async function holds(db:PoolClient,user:string,hash:Buffer,read:boolean,query:Record<string,unknown>,body:unknown) {
  const input = body as Record<string,unknown>|null
  if ((read && query.booking!==undefined) || (!read && input?.action==='bind')) {
    const booking = read ? query.booking : input?.booking
    const hold = read ? null : input?.hold
    if (!uuid(booking) || Object.keys(query).length!==(read?1:0) ||
      (!read && (!uuid(hold) || Object.keys(input ?? {}).length!==3))) return {status:400}
    const {rows} = await db.query('SELECT test_binding($1,$2,$3,$4) AS result',[user,hash,booking,hold])
    return rows[0].result as {status:number,items?:unknown[]}
  }
  if (Object.keys(query).length) return {status:400}
  const args = read ? {action:'history',id:null,seats:null,key:null} : parseHold(body)
  if (!args) return {status:400}
  const {rows} = await db.query<{result:{status:number,items:Hold[]}|{status:number}}>(
    'SELECT customer_holds($1,$2,$3,$4,$5,$6) AS result',[user,hash,args.action,args.id,args.seats,args.key])
  return rows[0].result
}

const groupFields="SELECT d.id,d.slug,d.date,d.remaining,d.capacity,d.booked,d.held,d.state,d.confirmation_deadline,d.demo,c.title,c.region,c.destination,c.days,c.pickup,c.end_city,c.route_stops,d.price,c.price_basis,c.stay FROM public_group_departures d JOIN public_catalog c ON c.slug=d.slug"
export const groupDepartures:RequestHandler=async(req,res)=>{
 res.set('Cache-Control','no-store')
 const {region='',q=''}=req.query
 if(Object.keys(req.query).some(k=>!['region','q'].includes(k))||typeof region!=='string'||typeof q!=='string'||q.length>100||!['','Kerala','Andhra Pradesh','Telangana','Karnataka','Tamil Nadu'].includes(region)){res.sendStatus(400);return}
 if(!pool){res.sendStatus(503);return}
 const {rows}=await pool.query(groupFields+" WHERE ($1='' OR c.region=$1) AND ($2='' OR strpos(lower(concat_ws(' ',c.title,c.pickup,array_to_string(c.route_stops,' '))),lower($2))>0) ORDER BY d.date,c.price,d.slug LIMIT 75",[region,q.trim()])
 res.json(rows)
}
export const groupDepartureDetail:RequestHandler=async(req,res)=>{
 res.set('Cache-Control','no-store')
 const id=req.params.id
 if(!uuid(id)){res.sendStatus(404);return}
 if(Object.keys(req.query).length){res.sendStatus(400);return}
 if(!pool){res.sendStatus(503);return}
 const {rows}=await pool.query(groupFields+" WHERE d.id=$1::uuid",[id])
 if(!rows.length){res.sendStatus(404);return}
 res.json(rows[0])
}
export async function groupReservations(db:PoolClient,user:string,hash:Buffer,read:boolean,query:Record<string,unknown>,body:unknown){
 if(Object.keys(query).length)return {status:400}
 const input=body as Record<string,unknown>|null
 let args:unknown[]
 if(read)args=['history',null,null,null]
 else if(input&&input.action==='hold'&&uuid(input.id)&&uuid(input.key)&&Number.isInteger(input.seats)&&Number(input.seats)>=1&&Number(input.seats)<=12&&Object.keys(input).length===4)args=['hold',input.id,input.seats,input.key]
 else if(input&&['reserve','cancel'].includes(String(input.action))&&uuid(input.id)&&Object.keys(input).length===2)args=[input.action,input.id,null,null]
 else return {status:400}
 const {rows}=await db.query('SELECT demo_group_action($1,$2,$3,$4,$5,$6) AS result',[user,hash,...args])
 return rows[0].result
}
