import type { PoolClient } from 'pg'
import type { CaseSummary, CaseThread } from '../../../../contracts/support.js'
import { safeText } from './support.js'
import { canHandleCases, caseCapability } from './workspace.js'

const validRef = (v:unknown):v is string => typeof v==='string' && /^[a-f0-9]{24}$/.test(v)

export function parseCase(body:unknown) {
  if (!body || typeof body!=='object' || Array.isArray(body)) return
  const {reference,action,claim,message} = body as Record<string,unknown>
  const size = Object.keys(body).length
  if (!validRef(reference)) return
  if (action==='claim' && size===2) return {reference,action,claim:null,message:null}
  if (typeof claim!=='string' || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(claim)) return
  if (action==='release' && size===3) return {reference,action,claim,message:null}
  if (action==='reply' && size===4 && safeText(message,600) && /^[\p{L}\p{M} .,?!’'()-]+$/u.test(message))
    return {reference,action,claim,message:message.trim()}
}

export async function cases(db:PoolClient,user:{id:string,role:string},hash:Buffer,
  read:boolean,query:Record<string,unknown>,body:unknown) {
  if (!canHandleCases(user.role,caseCapability)) return {status:403}
  const keys = Object.keys(query)
  if (keys.length && (!read || keys.length!==1 || !validRef(query.reference))) return {status:400}
  const change = read ? undefined : parseCase(body)
  if (!read && !change) return {status:400}
  await db.query("SELECT set_config('travel.case_actor',$1,true),set_config('travel.case_session',$2,true)",
    [user.id,hash.toString('hex')])
  if (change) {
    const {rows} = await db.query('SELECT change_demo_case($1,$2,$3,$4) AS applied',
      [change.reference,change.action,change.claim,change.message])
    return rows[0].applied ? {status:200,items:[]} : {status:409}
  }
  if (keys.length) {
    const {rows:[thread]} = await db.query<CaseThread>('SELECT claim,subject,messages FROM demo_case_thread($1)',[query.reference])
    if (!thread) return {status:404}
    const {claim,subject,messages} = thread
    return {status:200,items:[{claim,subject,messages:messages.map(({message,created_at,simulated})=>
      ({message,created_at,simulated}))}]}
  }
  const {rows} = await db.query<CaseSummary>('SELECT reference,category,created_at,mine FROM demo_case_queue()')
  return {status:200,items:rows.map(({reference,category,created_at,mine})=>({reference,category,created_at,mine}))}
}
