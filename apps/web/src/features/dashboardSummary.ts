import type {WorkspaceRole} from '../../../../contracts/workspace'
type Row=Record<string,unknown>
const record=(v:unknown):v is Row=>!!v&&typeof v==='object'&&!Array.isArray(v)
const date=(v:unknown):v is string=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(v)
const text=(v:unknown):v is string=>typeof v==='string'&&v.length>0
const countString=(v:unknown):v is string=>typeof v==='string'&&/^(0|[1-9]\d*)$/.test(v)
const seats=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=1
export type DraftSummary={count:number;next:{id:string;title:string;date:string;travelers:number}|null}
export type BookingSummary={count:number;active:number;cancelled:number;latest:{id:string;title:string;date:string;status:'simulated'|'simulated_cancelled'}|null}
export type JoinSummary={count:number;held:number;reserved:number;confirmed:number}
export function draftSummary(value:unknown,today:string):DraftSummary|null{
 if(!Array.isArray(value)||!value.every(r=>record(r)&&uuid(r.id)&&date(r.date)&&text(r.destination)&&seats(r.travelers)))return null
 const upcoming=value.filter(r=>r.date>=today).sort((a,b)=>a.date.localeCompare(b.date))[0]
 return {count:value.length,next:upcoming?{id:upcoming.id,title:text(upcoming.title)?upcoming.title:upcoming.destination,date:upcoming.date,travelers:upcoming.travelers}:null}
}
export function bookingSummary(value:unknown):BookingSummary|null{
 if(!Array.isArray(value)||!value.every(r=>record(r)&&uuid(r.id)&&date(r.date)&&text(r.title)&&(r.status==='simulated'||r.status==='simulated_cancelled')))return null
 const latest=value[0]
 return {count:value.length,active:value.filter(r=>r.status==='simulated').length,cancelled:value.filter(r=>r.status==='simulated_cancelled').length,latest:latest?{id:latest.id,title:latest.title,date:latest.date,status:latest.status}:null}
}
export function joinSummary(value:unknown,now:number):JoinSummary|null{
 if(!Array.isArray(value)||!value.every(r=>record(r)&&uuid(r.id)&&seats(r.seats)&&typeof r.held_until==='string'&&Number.isFinite(Date.parse(r.held_until))&&['Held','Reserved','Expired','Cancelled','Batch cancelled'].includes(String(r.reservation))&&['Filling up','Confirmed','Completed','Cancelled'].includes(String(r.state))))return null
 return {count:value.length,held:value.filter(r=>r.reservation==='Held'&&r.state==='Filling up'&&Date.parse(r.held_until)>now).length,reserved:value.filter(r=>r.reservation==='Reserved').length,confirmed:value.filter(r=>r.reservation==='Reserved'&&r.state==='Confirmed').length}
}
export interface StaffStatus{heading:string;detail:string;metrics:{label:string;value:string}[]}
export interface StaffTask{href:string;title:string;description:string;action:string}
export interface StaffRoleInfo{label:string;description:string;statusPath:string;statusHref:string;tasks:StaffTask[]}
export const staffRoles:Record<WorkspaceRole,StaffRoleInfo>={
 admin:{label:'Administration',description:'Review submitted partner applications and maintain the fictional travel catalogue.',statusPath:'/auth/workspace/partner-applications',statusHref:'/workspace/admin/partner-applications',tasks:[
  {href:'/workspace/admin/catalog',title:'Tour & group catalogue',description:'Manage published fictional tours, tier detail and dated group batches.',action:'Open catalogue'},
  {href:'/workspace/admin/partner-applications',title:'Partner applications',description:'Review submitted profiles and record local demo decisions.',action:'Review applications'}]},
 partner:{label:'Partner',description:'Maintain your own fictional package proposals and prepare them for local review.',statusPath:'/auth/workspace/partner/packages',statusHref:'/workspace/partner/packages',tasks:[
  {href:'/workspace/partner/packages',title:'Package proposals',description:'Create, edit, submit or withdraw your own demo proposals. Submission is not publication.',action:'Manage proposals'}]},
 finance:{label:'Finance',description:'Review simulated booking totals and test cancellation requests. No money is collected or paid out.',statusPath:'/auth/workspace/finance/demo-report',statusHref:'/workspace/finance/demo-report',tasks:[
  {href:'/workspace/finance/demo-report',title:'Booking report',description:'Inspect the inclusive date range and reconciled hypothetical record totals.',action:'View report'},
  {href:'/workspace/finance/test-reviews',title:'Test cancellation reviews',description:'Review test cancellation and refund requests; no real refund or money transfer.',action:'Open test reviews'}]},
 marketing:{label:'Marketing',description:'Prepare and manage your own local campaign drafts without publishing or sending them.',statusPath:'/auth/workspace/marketing/demo-campaigns',statusHref:'/workspace/marketing/demo-campaigns',tasks:[
  {href:'/workspace/marketing/demo-campaigns',title:'Campaign drafts',description:'Draft campaign copy and mark it ready for local review or archive it.',action:'Manage drafts'}]},
 ops:{label:'Operations',description:'Review itinerary, transport and accommodation planning checks for fictional fulfilment tasks.',statusPath:'/auth/workspace/ops/demo-fulfilment',statusHref:'/workspace/ops/demo-fulfilment',tasks:[
  {href:'/workspace/ops/demo-fulfilment',title:'Fulfilment checklist',description:'Mark local itinerary, transport and accommodation checks; checks are not real fulfilment.',action:'Open checklist'}]},
 support:{label:'Support',description:'Handle available demo cases and moderate private demo reviews within the assigned role.',statusPath:'/auth/workspace/support/demo-cases',statusHref:'/workspace/support/demo-cases',tasks:[
  {href:'/workspace/support/demo-cases',title:'Local cases',description:'Claim visible fictional support cases and save local replies.',action:'Open case queue'},
  {href:'/workspace/support/reviews',title:'Private review moderation',description:'Review submitted private feedback without publishing public reviews.',action:'Moderate reviews'}]},
}
export function staffSummary(role:WorkspaceRole,value:unknown):StaffStatus|null{
 const metric=(label:string,n:number|string)=>({label,value:typeof n==='number'?n.toLocaleString('en-IN'):BigInt(n).toLocaleString('en-IN')})
 if(role==='finance'){
  if(!record(value)||!date(value.from)||!date(value.to)||!countString(value.records)||!countString(value.active)||!countString(value.cancelled)||BigInt(value.active)+BigInt(value.cancelled)!==BigInt(value.records))return null
  return {heading:'Simulated booking report',detail:'Creation dates '+value.from+' to '+value.to+' (IST). No real revenue or funds.',metrics:[metric('Demo records',value.records),metric('Active records',value.active),metric('Cancelled records',value.cancelled)]}
 }
 if(!Array.isArray(value)||!value.every(record))return null
 if(role==='admin'){
  if(!value.every(r=>r.decision===null||['request_revisions','simulated_accepted','simulated_declined'].includes(String(r.decision))))return null
  return {heading:'Partner application queue',detail:'Submitted profiles currently visible in the authorized local review queue.',metrics:[metric('Submitted profiles',value.length),metric('Awaiting decision',value.filter(r=>r.decision===null).length)]}
 }
 if(role==='partner'||role==='marketing'){
  const states=role==='partner'?['draft','submitted','withdrawn']:['draft','ready-for-local-review','archived']
  if(!value.every(r=>states.includes(String(r.status))))return null
  return {heading:role==='partner'?'Your proposal records':'Your campaign records',detail:'Your own fictional records only.',metrics:[metric('Total records',value.length),metric('Drafts',value.filter(r=>r.status==='draft').length),metric(role==='partner'?'Submitted':'Ready for local review',value.filter(r=>r.status===states[1]).length)]}
 }
 if(role==='ops'){
  if(!value.every(r=>['itinerary','transport','accommodation'].every(k=>typeof r[k]==='boolean')))return null
  const complete=value.filter(r=>r.itinerary===true&&r.transport===true&&r.accommodation===true).length
  return {heading:'Local planning checklist',detail:'A marked checklist is a local review, not proof of travel fulfilment.',metrics:[metric('Visible tasks',value.length),metric('All checks marked',complete),metric('Tasks with checks left',value.length-complete)]}
 }
 if(!value.every(r=>typeof r.mine==='boolean'))return null
 return {heading:'Local case queue',detail:'Only cases visible to your authorized support workspace.',metrics:[metric('Visible cases',value.length),metric('Claimed by you',value.filter(r=>r.mine===true).length),metric('Other visible cases',value.filter(r=>r.mine===false).length)]}
}