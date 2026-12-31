import { cookies } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import type { WorkspaceIdentity, WorkspaceRole } from '../../../../contracts/workspace'
import { StaffFrame } from '@/components/StaffFrame'
import { WorkspaceActions } from './WorkspaceActions'
import { brand } from '@/lib/brand'

const names:Record<WorkspaceRole,string> = {
  admin:'Administration', partner:'Partner', finance:'Finance',
  marketing:'Marketing', ops:'Operations', support:'Support',
}

export async function Workspace({scope,children}:{scope?:string,children?:React.ReactNode}) {
  if (scope && !Object.hasOwn(names,scope)) notFound()
  const jar = await cookies()
  const cookie = ['__Host-travel_sid','travel_local_sid'].flatMap(name=>{
    const value = jar.get(name)?.value
    return value && /^[a-f0-9]{64}$/.test(value) ? [name+'='+value] : []
  }).join('; ')
  if (!cookie) redirect('/workspace/login')
  const response = await fetch('http://127.0.0.1:4000/auth/workspace'+(scope?'?scope='+scope:''),{
    headers:{cookie},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(5000),
  }).catch(()=>null)
  if (response?.status===401) redirect('/workspace/login')
  if (response?.status===403) return <main id="main-content" tabIndex={-1} className="ri-workflow mx-auto max-w-md px-5 py-14">
    <h1 className="mb-5 text-2xl font-semibold">Workspace access denied</h1>
    <a href="/account" className="underline">Open your account</a>
    <div className="mt-6"><WorkspaceActions/></div>
  </main>
  if (!response?.ok) return <main id="main-content" tabIndex={-1} className="p-10">
    <p role="alert">Workspace unavailable.</p><a className="underline" href="/workspace">Retry</a>
  </main>
  const user:WorkspaceIdentity = await response.json()
  if (!Object.hasOwn(names,user.role) || (scope && user.role!==scope) ||
      user.capability!=='workspace.'+user.role+'.self.read') notFound()
  if (!scope) redirect('/workspace/'+user.role)
  if (children && (user.role==='admin' || user.role==='partner' || user.role==='finance' || user.role==='ops' || user.role==='support' || user.role==='marketing')) return <StaffFrame role={user.role}>{children}</StaffFrame>
  return <StaffFrame role={user.role}><main id="main-content" tabIndex={-1} className="ri-workflow mx-auto max-w-lg px-5 py-14">
    <p className="text-muted">{brand.name} · Demo</p>
    <h1 className="my-5 text-3xl font-semibold">{names[user.role]} workspace</h1>
    <h2 className="font-semibold">Your workspace account</h2>
    <dl className="my-6 grid grid-cols-[auto_1fr] gap-4 border-y border-ink/20 py-5 wrap-anywhere">
      <dt>Name</dt><dd>{user.name}</dd>
      <dt>Email</dt><dd>{user.email}</dd>
      <dt>Role</dt><dd>{names[user.role]}</dd>
      <dt>Access</dt><dd>View your own account</dd>
    </dl>
    {user.role==='marketing' && <a className="mb-6 block font-semibold text-brand underline" href="/workspace/marketing/demo-campaigns">Demo campaign drafts</a>}
    {user.role==='support' && <a className="mb-6 block font-semibold text-brand underline" href="/workspace/support/reviews">Moderate private demo reviews</a>}
    {user.role==='support' && <a className="mb-6 block font-semibold text-brand underline" href="/workspace/support/demo-cases">Demo cases</a>}
    {user.role==='ops' && <a className="mb-6 block font-semibold text-brand underline" href="/workspace/ops/demo-fulfilment">Demo fulfilment checklist</a>}
    {user.role==='finance' && <a className="mb-6 block font-semibold text-brand underline" href="/workspace/finance/test-reviews">Test cancellation and refund review</a>}
    {user.role==='finance' && <a className="mb-6 block font-semibold text-brand underline" href="/workspace/finance/demo-report">Simulated booking report</a>}
    {user.role==='partner' && <a className="mb-6 block font-semibold text-brand underline" href="/workspace/partner/packages">Demo package proposals</a>}
    {user.role==='admin' && <a className="mb-6 block font-semibold text-brand underline" href="/workspace/admin/catalog">Manage tours and group departures</a>}
    {user.role==='admin' && <a className="mb-6 block font-semibold text-brand underline" href="/workspace/admin/partner-applications">Review demo partner applications</a>}
    <WorkspaceActions/>
  </main></StaffFrame>
}
