import {StaffText,StaffLocaleControl} from '@/features/StaffText'
import { WorkspaceActions } from '@/features/WorkspaceActions'
import { brand } from '@/lib/brand'

export default function Page() {
  return <main id="main-content" tabIndex={-1} className="ri-workflow mx-auto max-w-md px-5 py-14" lang="en">
    <p className="text-muted">{brand.name} · Local workspace</p>
    <h1 className="my-5 text-3xl font-semibold"><StaffText text={"Staff and partner sign-in"}/></h1>
    <p className="mb-6"><StaffText text={"For provisioned local test accounts only."}/></p>
    <StaffLocaleControl/><WorkspaceActions login/>
    <a className="underline" href="/login"><StaffText text={"Customer sign-in"}/></a>
  </main>
}
