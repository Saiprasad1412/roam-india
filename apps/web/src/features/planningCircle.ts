export const circleKinds=['destination','package','date'] as const
export type CircleKind=typeof circleKinds[number]
export type CircleRole='owner'|'member'
export interface CircleSummary{id:string;title:string;role:CircleRole;archived:boolean;memberCount:number}
export interface CircleMember{id:string;label:string;active:boolean}
export interface CircleInvite{id:string;created_at:string;expires_at:string;status:'Available'|'Used'|'Revoked'|'Expired'}
export interface CircleOption{id:string;kind:CircleKind;value:string;label:string;available:boolean;approvals:number;approvedByMe:boolean}
export interface CircleBoard extends CircleSummary{members:CircleMember[];invites:CircleInvite[];options:CircleOption[]}
export interface CircleReport{boards:CircleSummary[];board:CircleBoard|null;inviteCode?:string}
export const circleUUID=(value:unknown):value is string=>typeof value==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(value)
const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value)
const text=(value:unknown,max:number):value is string=>typeof value==='string'&&value.trim().length>0&&value.length<=max&&!/[\u0000-\u001f\u007f]/.test(value)
const uint=(value:unknown,max:number):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=0&&value<=max
const stamp=(value:unknown):value is string=>typeof value==='string'&&value.length<=40&&Number.isFinite(Date.parse(value))
export const validCircleCode=(value:string)=>/^[A-Za-z0-9_-]{43}$/.test(value)
export const validCircleTitle=(value:string)=>text(value.trim(),60)&&!/@|https?:|www\.|\d{7,}/i.test(value)
export function circleDateBounds(now=Date.now()){
 const india=now+330*60_000
 return {min:new Date(india+86400000).toISOString().slice(0,10),max:new Date(india+365*86400000).toISOString().slice(0,10)}
}
export function validCircleDate(value:string,now=Date.now()){
 const bounds=circleDateBounds(now)
 return /^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value&&value>=bounds.min&&value<=bounds.max
}
export const circleSlug=(value:unknown):value is string=>typeof value==='string'&&value.length<=80&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
function base(value:unknown):CircleSummary|null{
 if(!record(value)||!circleUUID(value.id)||!text(value.title,60)||!['owner','member'].includes(String(value.role))||typeof value.archived!=='boolean'||!uint(value.memberCount,12))return null
 return {id:value.id,title:value.title,role:value.role as CircleRole,archived:value.archived,memberCount:value.memberCount}
}
export function parseCircleReport(value:unknown,allowInvite=false):CircleReport|null{
 if(record(value)&&record(value.report))value=value.report
 if(!record(value)||!Array.isArray(value.boards)||value.boards.length>100)return null
 const boards=value.boards.map(base)
 if(boards.some(item=>!item))return null
 let board:CircleBoard|null=null
 if(value.board!==null){
  const summary=base(value.board),raw=value.board
  if(!summary||!record(raw)||!Array.isArray(raw.members)||!Array.isArray(raw.invites)||!Array.isArray(raw.options))return null
  if(summary.role==='member'&&(raw.members.length||raw.invites.length))return null
  const members:CircleMember[]=[],invites:CircleInvite[]=[],options:CircleOption[]=[]
  for(const m of raw.members){
   if(!record(m)||!circleUUID(m.id)||!text(m.label,80)||typeof m.active!=='boolean')return null
   members.push({id:m.id,label:m.label,active:m.active})
  }
  for(const i of raw.invites){
   if(!record(i)||!circleUUID(i.id)||!stamp(i.created_at)||!stamp(i.expires_at)||!['Available','Used','Revoked','Expired'].includes(String(i.status)))return null
   invites.push({id:i.id,created_at:i.created_at,expires_at:i.expires_at,status:i.status as CircleInvite['status']})
  }
  for(const o of raw.options){
   if(!record(o)||!circleUUID(o.id)||!circleKinds.includes(o.kind as CircleKind)||!text(o.value,80)||!text(o.label,200)||typeof o.available!=='boolean'||!uint(o.approvals,12)||typeof o.approvedByMe!=='boolean')return null
   if(o.kind==='date'?!/^\d{4}-\d{2}-\d{2}$/.test(o.value):!circleSlug(o.value))return null
   options.push({id:o.id,kind:o.kind as CircleKind,value:o.value,label:o.label,available:o.available,approvals:o.approvals,approvedByMe:o.approvedByMe})
  }
  board={...summary,members,invites,options}
 }
 const result:CircleReport={boards:boards as CircleSummary[],board}
 if(allowInvite&&typeof value.inviteCode==='string'&&validCircleCode(value.inviteCode)&&board?.role==='owner'&&!board.archived)result.inviteCode=value.inviteCode
 return result
}
export function circlePermissions(board:CircleSummary){
 return {manage:board.role==='owner'&&!board.archived,vote:!board.archived,leave:board.role==='member'&&!board.archived}
}
