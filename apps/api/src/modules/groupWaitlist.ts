import type {PoolClient} from 'pg'
const uuid=(value:unknown):value is string=>typeof value==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(value)

export function waitlistArgs(read:boolean,query:Record<string,unknown>,body:unknown){
 if(Object.keys(query).length)return
 if(read)return ['history',null,null] as const
 if(!body||typeof body!=='object'||Array.isArray(body))return
 const {action,id,seats}=body as Record<string,unknown>
 if(!uuid(id))return
 if(action==='join'&&Object.keys(body).length===3&&Number.isInteger(seats)&&Number(seats)>=1&&Number(seats)<=12)return ['join',id,seats] as const
 if(action==='remove'&&Object.keys(body).length===2)return ['remove',id,null] as const
}
export async function groupWaitlist(db:PoolClient,user:string,hash:Buffer,read:boolean,query:Record<string,unknown>,body:unknown){
 const args=waitlistArgs(read,query,body)
 if(!args)return {status:400}
 const {rows}=await db.query('SELECT demo_group_waitlist_action($1,$2,$3,$4,$5) AS result',[user,hash,...args])
 return rows[0].result
}
