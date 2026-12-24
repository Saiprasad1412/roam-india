import type { PoolClient } from 'pg'
import type { Inbox } from '../../../../contracts/inbox.js'

const uuid = (v:unknown)=>typeof v==='string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(v)

export function inboxArgs(read:boolean,query:Record<string,unknown>,body:unknown) {
  if (read) {
    const {after,limit='10'} = query
    if (Object.keys(query).some(k=>k!=='after' && k!=='limit') || (after!==undefined && !uuid(after)) ||
      typeof limit!=='string' || !/^([1-9]|1[0-9]|2[0-5])$/.test(limit)) return
    return [after??null,Number(limit),null]
  }
  if (Object.keys(query).length || !body || typeof body!=='object' || Object.keys(body).length!==2) return
  const {action,id} = body as Record<string,unknown>
  if (action==='read' && uuid(id)) return [null,null,id]
}

export async function inbox(db:PoolClient,user:string,hash:Buffer,read:boolean,query:Record<string,unknown>,body:unknown) {
  const args=inboxArgs(read,query,body)
  if (!args) return {status:400}
  const {rows} = await db.query<{result:{status:number,inbox:Inbox}|{status:number}}>(
    'SELECT customer_inbox($1,$2,$3,$4,$5) AS result',[user,hash,...args])
  return rows[0].result
}
