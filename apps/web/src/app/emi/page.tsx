'use client'
import {useLocale} from '@/lib/locale'
import {recordsText} from '@/features/recordsLocale'

import { useState } from 'react'
import { Header } from '@/components/Header'
import { inr, splitSavings } from '@/features/savings'

export default function Savings() {
 const {locale}=useLocale();const tx=(value:string)=>recordsText(value,locale)
  const [total,setTotal] = useState('')
  const [months,setMonths] = useState('3')
  const plan = splitSavings(total,months)
  const field = 'block w-full rounded-lg border p-3 mt-2'
  return <>
    <Header/>
    <main lang={locale} id="main-content" tabIndex={-1} className="ri-workflow mx-auto max-w-2xl space-y-6 px-5 py-10">
      <h1 className="text-3xl font-semibold">{tx("Trip savings planner")}</h1>
      <p>{tx("Split a fictional trip cost into monthly savings goals before travel. This is not an EMI offer. No credit, booking or collection is arranged.")}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label>{tx("Example total (INR)")}
          <input className={field} inputMode="decimal" value={total} maxLength={12}
            placeholder="10000.00" onChange={e=>setTotal(e.target.value)}/>
        </label>
        <label>{tx("Months to save")}
          <select className={field} value={months} onChange={e=>setMonths(e.target.value)}>
            {Array.from({length:36},(_,i)=><option key={i}>{i+1}</option>)}
          </select>
        </label>
      </div>
      <p role="status">{plan ? tx('Savings goal of')+' '+inr(plan.reduce((sum,n)=>sum+n,0))+' '+tx('over')+' '+months+' '+tx('month(s)')
        : tx('Enter ₹0.01 to ₹99,99,99,999.99 using digits and up to two decimal places.')}</p>
      {plan && <section>
        <h2 className="text-xl font-semibold">{tx("Monthly goals")}</h2>
        <p className="my-3 text-sm">{tx("Any leftover paise go to the earliest months, one paisa each.")}</p>
        <ol>{plan.map((amount,i)=><li className="flex justify-between border-t py-3 tabular-nums" key={i}>
          <span>{tx("Month")} {i+1}</span><strong>{inr(amount)}</strong>
        </li>)}</ol>
      </section>}
      <a className="underline" href="/packages">{tx("Browse demo packages")}</a>
    </main>
  </>
}
