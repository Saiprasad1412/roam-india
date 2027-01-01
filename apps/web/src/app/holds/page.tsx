'use client'
import {useLocale} from '@/lib/locale'
import {recordsText} from '@/features/recordsLocale'
import { Header } from '@/components/Header';import {AccountSectionNav} from '@/components/AccountSectionNav'
import { DepartureHolds } from '@/features/DepartureHolds'

export default function Page() {
 const {locale,t}=useLocale();const tx=(value:string)=>recordsText(value,locale)
  return <><Header/><main lang={locale} id="main-content" tabIndex={-1} className="ri-workflow ri-account-records mx-auto max-w-5xl px-5 pb-12">
    <AccountSectionNav/>
    <section className="ri-page-lead"><h1>{tx('My demo holds')}</h1><p>{t('Review temporary seat holds and their expiry. A hold is not a booking.','తాత్కాలిక సీటు హోల్డ్‌లు, వాటి గడువు చూడండి. హోల్డ్ అంటే బుకింగ్ కాదు.')}</p></section>
    <DepartureHolds/>
  </main></>
}
