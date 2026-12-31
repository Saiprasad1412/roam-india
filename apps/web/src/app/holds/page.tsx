import { Header } from '@/components/Header'
import { DepartureHolds } from '@/features/DepartureHolds'

export default function Page() {
  return <><Header/><main id="main-content" tabIndex={-1} className="ri-workflow mx-auto max-w-3xl px-5 pb-12">
    <a className="text-brand underline" href="/account">Account</a>
    <h1 className="mt-6 text-3xl font-semibold">My demo holds</h1>
    <DepartureHolds/>
  </main></>
}
