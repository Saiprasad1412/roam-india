import type { PoolClient } from 'pg'
import { transaction } from '../db.js'
import { gateway } from './razorpay.js'

export const provider = process.env.ROAM_HOSTED_DEMO==='1' ? undefined : gateway(process.env)
type Provider = NonNullable<typeof provider>
type Intent = {id:string,state:string,amount:number,order_id:string|null,fresh:boolean}

export async function capture(order:string,payment:string,amount:number,event:string|null) {
  return transaction(async db=>(await db.query('SELECT test_capture($1,$2,$3,$4) AS state',
    [order,payment,amount,event])).rows[0].state as string)
}

async function saveOrder(intent:string,order:string|null):Promise<boolean> {
  return transaction(async client=>(await client.query('SELECT test_order($1,$2) AS ok',[intent,order])).rows[0].ok)
}

export async function prepare(db:PoolClient,user:string,hash:Buffer,body:unknown,api=provider,save=saveOrder,record=capture) {
  if (!api) return {status:503}
  if (!body || typeof body!=='object') return {status:400}
  const {booking,action,payment,signature} = body as Record<string,unknown>
  if (typeof booking!=='string' || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(booking) ||
    !(action==='start' || action==='verify') || Object.keys(body).length!==(action==='start'?2:4)) return {status:400}
  const {rows:[intent]} = await db.query<Intent>('SELECT * FROM test_reserve($1,$2,$3,$4)',
    [user,hash,booking,action==='start'])
  if (!intent) return {status:404}
  if (action==='verify') {
    const order = intent.order_id
    if (!order || typeof payment!=='string' || !api.signed(order,payment,signature)) return {status:400}
    return {finish:async()=>{
      const amount = await api.captured(order,payment,intent.amount)
      if (!amount) return {state:'unverified'}
      return {state:await record(order,payment,amount,null)}
    }}
  }
  // The caller commits the reservation before executing this closure.
  return {finish:()=>start(intent,api,order=>save(intent.id,order))}
}

export async function start(i:Intent,api:Provider,save:(id:string|null)=>Promise<boolean>) {
  let order = i.order_id
  if (i.fresh && i.state==='creating') {
    try { order = await api.order(i.id,i.amount) } catch { order=null }
    if (!await save(order) || !order) return {state:'unknown'}
  } else if (i.state!=='ordered' || !order) return {state:i.state}
  return {state:'ordered',order,key:api.key,amount:i.amount,currency:'INR'}
}
