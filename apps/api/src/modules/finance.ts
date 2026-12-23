import type { PoolClient } from 'pg'
import type { DemoTotals } from '../../../../contracts/finance.js'
import { canReadDemoReport, financeReportCapability } from './workspace.js'

const day = 86_400_000
const iso = (ms:number)=>new Date(ms).toISOString().slice(0,10)
const valid = (date:unknown):date is string => typeof date==='string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) && iso(Date.parse(date))===date

export function reportPeriod(query:Record<string,unknown>, now=Date.now()) {
  const today = iso(now+330*60_000)
  if (!Object.keys(query).length) return {from:iso(Date.parse(today)-29*day),to:today,today}
  const {from,to} = query
  if (Object.keys(query).length!==2 || !valid(from) || !valid(to) || from<'2000-01-01' ||
      to>today || from>to || Date.parse(to)-Date.parse(from)>365*day) return
  return {from,to,today}
}

export function reconcile(row:DemoTotals) {
  const {records,active,cancelled,active_inr,cancelled_inr,combined_inr} = row
  const totals = {records,active,cancelled,active_inr,cancelled_inr,combined_inr}
  if (!Object.values(totals).every(n=>typeof n==='string' && /^(0|[1-9]\d*)$/.test(n)) ||
      BigInt(active)+BigInt(cancelled)!==BigInt(records) ||
      BigInt(active_inr)+BigInt(cancelled_inr)!==BigInt(combined_inr)) return
  return totals
}

export async function financeReport(db:PoolClient,user:{id:string,role:string},hash:Buffer,query:Record<string,unknown>) {
  if (!canReadDemoReport(user.role,financeReportCapability)) return {status:403}
  const period = reportPeriod(query)
  if (!period) return {status:400}
  await db.query("SELECT set_config('travel.finance_actor',$1,true),set_config('travel.finance_session',$2,true)",
    [user.id,hash.toString('hex')])
  const {rows} = await db.query<DemoTotals>(
    'SELECT records,active,cancelled,active_inr,cancelled_inr,combined_inr FROM finance_demo_report($1,$2)',
    [period.from,period.to])
  if (!rows.length) return {status:403}
  const totals = reconcile(rows[0])
  if (!totals) return {status:503}
  return {status:200, report:{...period,...totals}}
}
