import type { PoolClient } from 'pg'
import type { DemoTask } from '../../../../contracts/fulfilment.js'
import { canManageFulfilment, fulfilmentCapability } from './workspace.js'

export function parseCheck(body:unknown) {
  if (!body || typeof body!=='object' || Object.keys(body).length!==3) return
  const {reference,item,checked} = body as Record<string,unknown>
  if (typeof reference!=='string' || !/^[0-9a-f]{24}$/.test(reference) ||
      (item!=='itinerary' && item!=='transport' && item!=='accommodation') ||
      typeof checked!=='boolean') return
  return {reference,item,checked}
}

export async function fulfilment(db:PoolClient,user:{id:string,role:string},hash:Buffer,
  read:boolean,query:Record<string,unknown>,body:unknown) {
  if (!canManageFulfilment(user.role,fulfilmentCapability)) return {status:403}
  if (Object.keys(query).length) return {status:400}
  const update = read ? undefined : parseCheck(body)
  if (!read && !update) return {status:400}
  await db.query("SELECT set_config('travel.ops_actor',$1,true),set_config('travel.ops_session',$2,true)",
    [user.id,hash.toString('hex')])
  if (update) {
    const {rows} = await db.query('SELECT set_demo_ops_check($1,$2,$3) AS applied',
      [update.reference,update.item,update.checked])
    if (!rows[0].applied) return {status:409}
  }
  const {rows} = await db.query<DemoTask>(
    'SELECT reference,title,trip_date,travelers,pickup,itinerary,transport,accommodation FROM demo_ops_queue()')
  return {status:200,items:rows.map(({reference,title,trip_date,travelers,pickup,itinerary,transport,accommodation})=>
    ({reference,title,trip_date,travelers,pickup,itinerary,transport,accommodation}))}
}
