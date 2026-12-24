import type { PoolClient } from 'pg'
import { safeText } from './support.js'
import { canModerate, moderationCapability } from './workspace.js'
import type { PrivateReview } from '../../../../contracts/privateReviews.js'

export function reviewArgs(staff:boolean,read:boolean,query:Record<string,unknown>,body:unknown) {
  if (read) {
    const {page='1'}=query
    if (Object.keys(query).some(k=>k!=='page') || typeof page!=='string' ||
      !/^[1-9]\d{0,4}$/.test(page) || Number(page)>10000) return
    return ['list',null,null,null,null,Number(page)]
  }
  if (Object.keys(query).length || !body || typeof body!=='object') return
  const {action,reference,revision,rating,text}=body as Record<string,unknown>
  const size=Object.keys(body).length
  if (typeof reference!=='string' || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(reference) ||
    typeof revision!=='number' || !Number.isInteger(revision) || revision<0 || revision>2147483646) return
  if (!staff && action==='save' && size===5 && typeof rating==='number' && Number.isInteger(rating) &&
    rating>=1 && rating<=5 && safeText(text,500) && text.trim().length>=10 &&
    /^[\p{L}\p{M} .,!?()'’-]+$/u.test(text) && /\p{L}/u.test(text))
    return [action,reference,revision,rating,text.trim(),null]
  if (size===3 && revision>0 && (staff ? action==='changes'||action==='reviewed' : action==='submit'))
    return [action,reference,revision,null,null,null]
}

export async function privateReviews(db:PoolClient,user:{id:string,role:string},hash:Buffer,
  staff:boolean,read:boolean,query:Record<string,unknown>,body:unknown) {
  if (staff ? !canModerate(user.role,moderationCapability) : user.role!=='customer') return {status:403}
  const args=reviewArgs(staff,read,query,body)
  if (!args) return {status:400}
  const {rows}=await db.query<{result:{status:number,items:PrivateReview[]}|{status:number}}>(
    'SELECT private_review($1,$2,$3,$4,$5,$6,$7,$8,$9) AS result',[user.id,hash,staff,...args])
  return rows[0].result
}
