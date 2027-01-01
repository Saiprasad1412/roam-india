import type {PoolClient} from 'pg'
import {randomBytes} from 'node:crypto'
import {digest} from './security.js'
const uuid=(s:unknown):s is string=>typeof s==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(s)
const code=(s:unknown):s is string=>typeof s==='string'&&/^[A-Za-z0-9_-]{43}$/.test(s)
const validTitle=(s:unknown):s is string=>typeof s==='string'&&s.trim().length>=1&&s.trim().length<=60&&!/[\x00-\x1f\x7f@]|https?:|www\.|\d{7,}/i.test(s)
type Args={op:string;board:string|null;target:string|null;payload:Record<string,unknown>;secret:Buffer|null;inviteCode?:string}
export function circleArgs(read:boolean,query:Record<string,unknown>,body:unknown):Args|undefined{
 const base={board:null,target:null,payload:{},secret:null}
 if(read){if(!Object.keys(query).length)return {...base,op:'list'};if(Object.keys(query).length===1&&uuid(query.id))return {...base,op:'detail',board:query.id};return}
 if(Object.keys(query).length||!body||typeof body!=='object'||Array.isArray(body))return
 const b=body as Record<string,unknown>,n=Object.keys(b).length,op=b.action
 if(op==='create'&&n===2&&validTitle(b.title))return {...base,op,payload:{title:b.title.trim()}}
 if(op==='redeem'&&n===2&&code(b.code))return {...base,op,secret:digest(b.code)}
 if(!uuid(b.id))return
 if(op==='invite'&&n===2){const inviteCode=randomBytes(32).toString('base64url');return {...base,op,board:b.id,secret:digest(inviteCode),inviteCode}}
 if((op==='archive'||op==='leave')&&n===2)return {...base,op,board:b.id}
 if(op==='add-option'&&n===4&&typeof b.kind==='string'&&['package','destination','date'].includes(b.kind)&&typeof b.value==='string'&&/^[a-z0-9-]{1,80}$/.test(b.value))return {...base,op,board:b.id,payload:{kind:b.kind,value:b.value}}
 if(!uuid(b.target))return
 if((op==='revoke-invite'||op==='remove-member'||op==='remove-option')&&n===3)return {...base,op,board:b.id,target:b.target}
 if(op==='vote'&&n===4&&typeof b.approved==='boolean')return {...base,op,board:b.id,target:b.target,payload:{approved:b.approved}}
}
export async function planningCircle(db:PoolClient,user:string,hash:Buffer,read:boolean,query:Record<string,unknown>,body:unknown){
 const args=circleArgs(read,query,body)
 if(!args)return {status:400}
 const {rows}=await db.query('SELECT planning_circle_action($1,$2,$3,$4,$5,$6,$7) AS result',[user,hash,args.op,args.board,args.target,args.payload,args.secret])
 const result=rows[0].result
 if(result.status===200&&args.inviteCode&&result.report)result.report.inviteCode=args.inviteCode
 return result
}