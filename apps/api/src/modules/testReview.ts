import type { PoolClient } from 'pg'
import { canReviewTests, testReviewCapability } from './workspace.js'

const uuid = (v:unknown)=>typeof v==='string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(v)

export async function testReview(db:PoolClient,user:{id:string,role:string},hash:Buffer,
  staff:boolean,read:boolean,query:Record<string,unknown>,body:unknown) {
  if (staff ? !canReviewTests(user.role,testReviewCapability) : user.role!=='customer') return {status:403}
  if (Object.keys(query).length!==(read && !staff?1:0)) return {status:400}
  const input = body as Record<string,unknown>|null
  const target = read ? (staff?null:query.booking) : staff?input?.reference:input?.booking
  const action = read ? (staff?'queue':'status') : input?.action
  if (!(staff && read) && !uuid(target)) return {status:400}
  if (!read && (Object.keys(input??{}).length!==2 ||
    (staff ? !['cancel','decline','acknowledge'].some(v=>v===action) : action!=='request'))) return {status:400}
  const {rows} = await db.query('SELECT test_review($1,$2,$3,$4,$5) AS result',
    [user.id,hash,staff,target,action])
  return rows[0].result as {status:number,items?:unknown[]}
}
