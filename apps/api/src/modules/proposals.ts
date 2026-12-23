import type { PoolClient } from 'pg'
import type { Proposal, ProposalFields } from '../../../../contracts/proposals.js'
import { canPropose, proposalCapability } from './workspace.js'

const bounds = {
  title:[3,90],destination:[2,60],region:[2,60],pickup:[2,60],
  inclusions:[3,250],exclusions:[3,250],stay:[2,80],meals:[2,80],
  transport:[2,80],guide:[2,80],
} as const
const keys = Object.keys(bounds) as (keyof typeof bounds)[]
const uuid = (v:unknown):v is string => typeof v==='string' &&
  /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(v)
const positive = (n:unknown,max:number):n is number =>
  typeof n==='number' && Number.isInteger(n) && n>=1 && n<=max

export function parseFields(value:unknown):ProposalFields|undefined {
  if (!value || typeof value!=='object' || Object.keys(value).length!==keys.length+2) return
  const input = value as Record<string,unknown>
  if (!positive(input.days,30) || !positive(input.price_inr,1000000)) return
  const result = {} as Record<keyof typeof bounds,string>
  for (const key of keys) {
    const text = input[key]
    const [min,max] = bounds[key]
    if (typeof text!=='string' || text.length>max || text.trim().length<min ||
        !/^[\p{L}\p{M} &.,'’()\-]+$/u.test(text) || !/\p{L}/u.test(text) ||
        /\b(?:gstin|gst|aadhaar|aadhar|passport|ifsc|iban|bank|pan|upi|password|cvv)\b|[a-z]\.[a-z]/i.test(text)) return
    result[key] = text.trim()
  }
  return {...result,days:input.days,price_inr:input.price_inr}
}

const columns = [...keys,'days','price_inr'] as const
const projection = 'id,demo,status,revision,updated_at,'+columns.join(',')
const params = columns.map((_,index)=>'$'+(index+2))
const edits = columns.map((key,index)=>key+'='+params[index]).join(',')

export function parseIntent(body:unknown) {
  if (!body || typeof body!=='object') return
  const {action,id,revision,fields,demo} = body as Record<string,unknown>
  const size = Object.keys(body).length
  if (action==='create' && size===3 && demo===true) {
    const clean = parseFields(fields)
    if (clean) return {action,fields:clean} as const
  }
  if (!uuid(id) || !positive(revision,2147483647)) return
  if (action==='edit' && size===5 && demo===true) {
    const clean = parseFields(fields)
    if (clean) return {action,id,revision,fields:clean} as const
  }
  if (size===3 && (action==='submit'||action==='withdraw'||action==='reopen')) return {action,id,revision} as const
}

// The authentication transaction already locks the partner's user and session.
export async function proposals(db:PoolClient,user:{id:string,role:string},hash:Buffer,
  read:boolean,query:Record<string,unknown>,body:unknown) {
  if (!canPropose(user.role,proposalCapability)) return {status:403}
  if (Object.keys(query).some(k=>!read || k!=='id') || (query.id!==undefined && !uuid(query.id))) return {status:400}
  await db.query("SELECT set_config('travel.proposal_actor',$1,true),set_config('travel.proposal_session',$2,true)",
    [user.id,hash.toString('hex')])
  const load = async (id?:string) => (await db.query<Proposal>(
    'SELECT '+projection+' FROM partner_proposals WHERE owner_id=$1 AND ($2::uuid IS NULL OR id=$2) ORDER BY updated_at DESC,id',
    [user.id,id ?? null])).rows
  if (read) {
    const items = await load(query.id)
    return query.id && !items.length ? {status:404} : {status:200,items}
  }
  const input = parseIntent(body)
  if (!input) return {status:400}
  const audit = () => db.query('INSERT INTO audit_events(actor_id,action) VALUES ($1,$2)',[user.id,'proposal_'+input.action])
  if (input.action==='create') {
    const {rows} = await db.query<Proposal>(
      'INSERT INTO partner_proposals(owner_id,'+columns.join(',')+') VALUES ($1,'+params.join(',')+') RETURNING '+projection,
      [user.id,...columns.map(k=>input.fields[k])])
    await audit()
    return {status:200,items:rows}
  }
  const [current] = await load(input.id)
  if (!current) return {status:404}
  if (input.action==='edit') {
    if (current.status!=='draft' || current.revision!==input.revision) return {status:409}
    const result = await db.query('UPDATE partner_proposals SET '+edits+
      ' WHERE owner_id=$1 AND id=$14 AND revision=$15 AND status=\'draft\'',
      [user.id,...columns.map(k=>input.fields[k]),input.id,input.revision])
    if (!result.rowCount) return {status:409}
  } else {
    const [from,to] = ({submit:['draft','submitted'],withdraw:['submitted','withdrawn'],reopen:['withdrawn','draft']} as const)[input.action]
    if (input.action!=='reopen' && current.status===to && [current.revision,current.revision-1].includes(input.revision)) {
      return {status:200,items:[current]}
    }
    if (current.status!==from || current.revision!==input.revision) return {status:409}
    const result = await db.query('UPDATE partner_proposals SET status=$1 WHERE owner_id=$2 AND id=$3 AND revision=$4 AND status=$5',
      [to,user.id,input.id,input.revision,from])
    if (!result.rowCount) return {status:409}
  }
  await audit()
  return {status:200,items:await load(input.id)}
}
