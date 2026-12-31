import { WorkspaceActions } from '@/features/WorkspaceActions'
import { brand } from '@/lib/brand'

export default function Page() {
  return <main id="main-content" tabIndex={-1} className="ri-workflow mx-auto max-w-md px-5 py-14">
    <p className="text-muted">{brand.name} · Local workspace</p>
    <h1 className="my-5 text-3xl font-semibold">Staff and partner sign-in</h1>
    <p className="mb-6">For provisioned local test accounts only.</p>
    <WorkspaceActions login/>
    <a className="underline" href="/login">Customer sign-in</a>
  </main>
}
