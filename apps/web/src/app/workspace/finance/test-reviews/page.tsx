import {StaffText,StaffLocaleControl} from '@/features/StaffText'
import { Workspace } from '@/features/Workspace'
import { TestReviews } from '@/features/TestReviews'

export default function Page() {
  return <Workspace scope="finance"><main id="main-content" tabIndex={-1} className="ri-workflow mx-auto max-w-3xl px-5 py-10">
    <a className="underline" href="/workspace/finance"><StaffText text={"Finance workspace"}/></a>
    <h1 className="my-5 text-3xl font-semibold"><StaffText text={"Test cancellation and refund review"}/></h1>
    <TestReviews/>
  </main></Workspace>
}
