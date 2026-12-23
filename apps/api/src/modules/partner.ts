import type { PoolClient } from 'pg'
import type { ApplicationFields, ApplicationStatus, PartnerApplication, Service } from '../../../../contracts/partner.js'

const services:Service[] = ['Tour packages','Hotel','Transport','Guide','Restaurant']
const text = (value:unknown,min:number,max:number):value is string =>
  typeof value==='string' && value.trim().length>=min && value.length<=max &&
  /^[\p{L}\p{M} &.,'’()\-]+$/u.test(value) && /\p{L}/u.test(value) &&
  !/\b(?:gstin|gst|aadhaar|aadhar|passport|ifsc|iban|bank|pan|upi)\b|[a-z]\.[a-z]/i.test(value)

export function validFields(input:unknown):input is ApplicationFields {
  if (!input || typeof input!=='object' || Object.keys(input).length!==4) return false
  const {organization,region,profile,services:list} = input as ApplicationFields
  return text(organization,2,80) && text(region,2,60) && text(profile,10,400) &&
    Array.isArray(list) && list.length>=1 && list.length<=services.length &&
    new Set(list).size===list.length && list.every(item=>services.includes(item))
}

export function parseApplication(body:unknown) {
  if (!body || typeof body!=='object') return
  const {action,id,revision,fields} = body as Record<string,unknown>
  const size = Object.keys(body).length
  if (action==='create' && size===2 && validFields(fields)) return {action,fields} as const
  if (typeof id!=='string' || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id) ||
      typeof revision!=='number' || !Number.isSafeInteger(revision) || revision<1) return
  if (action==='edit' && size===4 && validFields(fields)) return {action,id,revision,fields} as const
  if (size===3 && (action==='submit'||action==='withdraw'||action==='reopen')) return {action,id,revision} as const
}

export function transition(status:ApplicationStatus,action:'submit'|'withdraw'|'reopen') {
  const [before,after] = ({
    submit:['draft','submitted'],withdraw:['submitted','withdrawn'],reopen:['withdrawn','draft'],
  } as const)[action]
  if (status===after && action!=='reopen') return status
  return status===before ? after : undefined
}

const columns = 'id,organization,region,services,profile,status,revision,updated_at'

// The shared authentication transaction already holds the customer row lock.
export async function partnerApplication(db:PoolClient,user:string,read:boolean,query:Record<string,unknown>,body:unknown) {
  if (Object.keys(query).length) return {status:400}
  await db.query("SELECT set_config('travel.customer_id',$1,true)",[user])
  const load = async () => (await db.query<PartnerApplication>(
    'SELECT '+columns+`, (SELECT r.decision FROM partner_reviews r
       WHERE r.application_id=a.id AND r.reviewed_revision=a.revision AND a.status='submitted') AS decision
     FROM partner_applications a WHERE a.user_id=$1`,[user])).rows
  if (read) return {status:200,items:await load()}
  const input = parseApplication(body)
  if (!input) return {status:400}
  const [current] = await load()
  if (input.action==='create') {
    if (current) return {status:409}
  } else if (!current || current.id!==input.id) return {status:404}

  if (input.action==='create' || input.action==='edit') {
    const {organization,region,services,profile} = input.fields
    const values = [user,organization.trim(),region.trim(),services,profile.trim()]
    if (input.action==='create') {
      await db.query('INSERT INTO partner_applications(user_id,organization,region,services,profile) VALUES ($1,$2,$3,$4,$5)',values)
    } else {
      if (current.status!=='draft' || input.revision!==current.revision) return {status:409}
      await db.query('UPDATE partner_applications SET organization=$2,region=$3,services=$4,profile=$5 WHERE user_id=$1 AND id=$6',
        [...values,current.id])
    }
  } else {
    const next = transition(current.status,input.action)
    if (!next) return {status:409}
    if (next===current.status && [current.revision,current.revision-1].includes(input.revision)) {
      return {status:200,items:[current]}
    }
    if (input.revision!==current.revision) return {status:409}
    await db.query('UPDATE partner_applications SET status=$3 WHERE user_id=$1 AND id=$2',[user,current.id,next])
  }
  await db.query('INSERT INTO audit_events(actor_id,action) VALUES ($1,$2)',[user,'partner_application_'+input.action])
  return {status:200,items:await load()}
}
