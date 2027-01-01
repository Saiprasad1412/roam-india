'use client'
import {useLocale} from '@/lib/locale'
import {recordsText} from '@/features/recordsLocale'
import { Header } from '@/components/Header'
import { DepartureHolds } from '@/features/DepartureHolds'

export default function Page() {
 const {locale}=useLocale();const tx=(value:string)=>recordsText(value,locale)
  return <><Header/><main lang={locale} id="main-content" tabIndex={-1} className="ri-workflow mx-auto max-w-3xl px-5 pb-12">
    <a className="text-brand underline" href="/account">{tx("Account")}</a>
    <h1 className="mt-6 text-3xl font-semibold">{tx("My demo holds")}</h1>
    <DepartureHolds/>
  </main></>
}
