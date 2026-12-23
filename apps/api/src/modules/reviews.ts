import type { PoolClient } from 'pg'
import type { ReviewProfile } from '../../../../contracts/partner.js'
import { canReview, partnerReviewCapability } from './workspace.js'

const uuid = (value:unknown):value is string => typeof value==='string' &&
  /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(value)

export async function reviewQueue(db:PoolClient,actor:{id:string,role:string},hash:Buffer,
  read:boolean,query:Record<string,unknown>,body:unknown) {
  if (!canReview(actor.role,partnerReviewCapability)) return {status:403}
  if (Object.keys(query).some(k=>!read || k!=='id') || (query.id!==undefined && !uuid(query.id))) return {status:400}
  await db.query("SELECT set_config('travel.review_actor',$1,true),set_config('travel.review_session',$2,true)",
    [actor.id,hash.toString('hex')])
  if (!read) {
    if (!body || typeof body!=='object' || Object.keys(body).length!==3) return {status:400}
    const {id,revision,decision} = body as Record<string,unknown>
    if (!uuid(id) || typeof revision!=='number' || !Number.isInteger(revision) || revision<1 || revision>2147483647 ||
        typeof decision!=='string' || !['request_revisions','simulated_accepted','simulated_declined'].includes(decision)) return {status:400}
    const result = await db.query('SELECT record_demo_review($1,$2,$3) AS recorded',[id,revision,decision])
    return result.rows[0].recorded ? {status:200,items:[]} : {status:409}
  }
  const {rows} = await db.query<ReviewProfile>('SELECT id,revision,organization,region,services,profile,decision FROM submitted_profiles($1)',[query.id ?? null])
  if (query.id && !rows.length) return {status:404}
  return {status:200,items:rows.map(({id,revision,organization,region,services,profile,decision})=>
    ({id,revision,organization,region,services,profile,decision}))}
}
