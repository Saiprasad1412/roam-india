import type { PoolClient } from 'pg'
import type { Campaign, CampaignFields } from '../../../../contracts/campaigns.js'
import { canManageCampaigns, campaignCapability } from './workspace.js'

const uuid = (v:unknown):v is string => typeof v==='string' &&
  /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(v)
const positive = (n:unknown,max:number):n is number =>
  typeof n==='number' && Number.isInteger(n) && n>=1 && n<=max

function fictional(v:unknown,max:number):v is string {
  return typeof v==='string' && v.length<=max && v.trim().length>=3 &&
    /^[\p{L}\p{M} .,!?()'’-]+$/u.test(v) && /\p{L}/u.test(v) &&
    !/\p{L}\.\p{L}|\b(discount|off|budget|price|free|sale|offer|target|tracking|contact|call|email|phone|bank|passport|aadhaar|password)\b/iu.test(v)
}

function parseFields(value:unknown):CampaignFields|undefined {
  if (!value || typeof value!=='object' || Object.keys(value).length!==6) return
  const {title,category,objective,channel,copy_text,planned} = value as Record<string,unknown>
  if (!fictional(title,90) || !fictional(copy_text,400) ||
      (category!=='Nature' && category!=='Heritage' && category!=='Backwaters') ||
      (objective!=='Discovery' && objective!=='Trip inspiration') ||
      (channel!=='Website' && channel!=='Email' && channel!=='Social')) return
  if (planned!==null) {
    if (typeof planned!=='string' || !/^\d{4}-\d\d-\d\d$/.test(planned) ||
        planned<'2000-01-01' || planned>'2100-12-31' || !Number.isFinite(Date.parse(planned)) ||
        new Date(planned).toISOString().slice(0,10)!==planned) return
  }
  return {title:title.trim(),category,objective,channel,copy_text:copy_text.trim(),planned}
}

const columns = ['title','category','objective','channel','copy_text','planned'] as const
const projection = 'id,demo,status,revision,updated_at,'+columns.slice(0,-1).join(',')+",to_char(planned,'YYYY-MM-DD') AS planned"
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
  if (size===3 && (action==='ready'||action==='archive'||action==='reopen')) return {action,id,revision} as const
}

// The authentication transaction already locks the marketing's user and session.
export async function campaigns(db:PoolClient,user:{id:string,role:string},hash:Buffer,
  read:boolean,query:Record<string,unknown>,body:unknown) {
  if (!canManageCampaigns(user.role,campaignCapability)) return {status:403}
  if (Object.keys(query).some(k=>!read || k!=='id') || (query.id!==undefined && !uuid(query.id))) return {status:400}
  await db.query("SELECT set_config('travel.campaign_actor',$1,true),set_config('travel.campaign_session',$2,true)",
    [user.id,hash.toString('hex')])
  const load = async (id?:string) => (await db.query<Campaign>(
    'SELECT '+projection+' FROM demo_campaigns WHERE owner_id=$1 AND ($2::uuid IS NULL OR id=$2) ORDER BY updated_at DESC,id',
    [user.id,id ?? null])).rows
  if (read) {
    const items = await load(query.id)
    return query.id && !items.length ? {status:404} : {status:200,items}
  }
  const input = parseIntent(body)
  if (!input) return {status:400}
  const audit = () => db.query('INSERT INTO audit_events(actor_id,action) VALUES ($1,$2)',[user.id,'campaign_'+input.action])
  if (input.action==='create') {
    const {rows} = await db.query<Campaign>(
      'INSERT INTO demo_campaigns(owner_id,'+columns.join(',')+') VALUES ($1,'+params.join(',')+') RETURNING '+projection,
      [user.id,...columns.map(k=>input.fields[k])])
    await audit()
    return {status:200,items:rows}
  }
  const [current] = await load(input.id)
  if (!current) return {status:404}
  if (input.action==='edit') {
    if (current.status!=='draft' || current.revision!==input.revision) return {status:409}
    const result = await db.query('UPDATE demo_campaigns SET '+edits+
      ' WHERE owner_id=$1 AND id=$8 AND revision=$9 AND status=\'draft\'',
      [user.id,...columns.map(k=>input.fields[k]),input.id,input.revision])
    if (!result.rowCount) return {status:409}
  } else {
    const [from,to] = ({ready:['draft','ready-for-local-review'],archive:['ready-for-local-review','archived'],reopen:['archived','draft']} as const)[input.action]
    if (current.status===to && [current.revision,current.revision-1].includes(input.revision)) {
      return {status:200,items:[current]}
    }
    const allowed = current.status===from || (input.action==='archive' && current.status==='draft')
    if (!allowed || current.revision!==input.revision) return {status:409}
    const result = await db.query('UPDATE demo_campaigns SET status=$1 WHERE owner_id=$2 AND id=$3 AND revision=$4 AND status=$5',
      [to,user.id,input.id,input.revision,current.status])
    if (!result.rowCount) return {status:409}
  }
  await audit()
  return {status:200,items:await load(input.id)}
}
