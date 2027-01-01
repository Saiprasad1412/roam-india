import {localApiBase} from '@/lib/localApiBase'
import {cookies} from 'next/headers'
import {notFound,redirect} from 'next/navigation'
import type {WorkspaceIdentity} from '../../../../contracts/workspace'
import {StaffFrame} from '@/components/StaffFrame'
import {WorkspaceActions} from './WorkspaceActions'
import {staffRoles,staffSummary} from './dashboardSummary'
import styles from './DashboardEditorial.module.css'

function Arrow(){return <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>}
export async function Workspace({scope,children}:{scope?:string,children?:React.ReactNode}){
 if(scope&&!Object.hasOwn(staffRoles,scope))notFound()
 const jar=await cookies()
 const cookie=['__Host-travel_sid','travel_local_sid'].flatMap(name=>{const value=jar.get(name)?.value;return value&&/^[a-f0-9]{64}$/.test(value)?[name+'='+value]:[]}).join('; ')
 if(!cookie)redirect('/workspace/login')
 const request=(path:string)=>fetch(localApiBase()+path,{headers:{cookie},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(5000)}).catch(()=>null)
 const response=await request('/auth/workspace'+(scope?'?scope='+scope:''))
 if(response?.status===401)redirect('/workspace/login')
 if(response?.status===403)return <main id="main-content" tabIndex={-1} className={styles.centerPanel}><h1>Workspace access denied</h1><p>Your account does not have permission to open this workspace.</p><a className={styles.secondary} href="/account">Open your account</a><div className={styles.signout}><WorkspaceActions/></div></main>
 if(!response?.ok)return <main id="main-content" tabIndex={-1} className={styles.centerPanel}><h1>Workspace unavailable</h1><p role="alert">Your workspace could not be loaded. Please retry.</p><a className={styles.primary} href={scope?'/workspace/'+scope:'/workspace'}>Retry</a></main>
 const user:WorkspaceIdentity|null=await response.json().catch(()=>null)
 if(!user||typeof user.name!=='string'||typeof user.email!=='string'||!Object.hasOwn(staffRoles,user.role)||(scope&&user.role!==scope)||user.capability!=='workspace.'+user.role+'.self.read')notFound()
 if(!scope)redirect('/workspace/'+user.role)
 if(children)return <StaffFrame role={user.role}>{children}</StaffFrame>
 const role=staffRoles[user.role]
 // One role-scoped, existing authorized data source; don't fetch other roles or per-record details.
 const statusResponse=await request(role.statusPath)
 if(statusResponse?.status===401)redirect('/workspace/login')
 const status=statusResponse?.ok?staffSummary(user.role,await statusResponse.json().catch(()=>null)):null
 return <StaffFrame role={user.role}><main id="main-content" tabIndex={-1} className={styles.staffShell}>
  <div className={styles.workspaceHero}><div><p className={styles.eyebrowLight}>Business workspace · local preview</p><h1>{role.label} overview</h1><p>{role.description}</p></div><div className={styles.workspaceRole}><span>Authorized workspace</span><strong>{role.label}</strong><small>Role-restricted access</small></div></div>
  <div className={styles.disclosure}><strong>Demo operations only.</strong> Workspaces use fictional records. They do not publish real listings, send campaigns, charge customers, fulfill travel, or issue refunds.</div>
  <section aria-labelledby="workspace-status-heading"><header className={styles.sectionHeader}><div><p className={styles.eyebrowLight}>Current local status</p><h2 id="workspace-status-heading">{status?.heading??'Workspace status'}</h2></div><a href={'/workspace/'+user.role} className={styles.textLink}>Refresh <Arrow/></a></header>
   {status?<><p className={styles.statusNote}>{status.detail}</p><div className={styles.staffMetrics}>{status.metrics.map(metric=><article className={styles.metric} key={metric.label}><p className={styles.metricLabel}>{metric.label}</p><strong className={styles.metricCount}>{metric.value}</strong></article>)}</div><a href={role.statusHref} className={styles.textLink}>Open the underlying records <Arrow/></a></>:<div className={styles.centerPanel} role="alert"><h3>Status unavailable</h3><p>Could not verify the current local records. No counts are shown until the authorized source responds.</p><a className={styles.primary} href={'/workspace/'+user.role}>Retry status</a><a className={styles.secondary} href={role.statusHref}>Open workspace tool</a></div>}
  </section>
  <section className={styles.workspaceTasks} aria-labelledby="workspace-actions-heading"><header className={styles.sectionHeader}><div><p className={styles.eyebrowLight}>Your available tools</p><h2 id="workspace-actions-heading">Take action</h2></div></header><div className={styles.taskGrid}>{role.tasks.map(task=><article key={task.href} className={styles.taskCard}><h3>{task.title}</h3><p>{task.description}</p><a className={styles.primary} href={task.href}>{task.action} <Arrow/></a></article>)}</div></section>
  <section className={styles.staffIdentity}><div><p className={styles.eyebrowLight}>Your staff account</p><h2>{user.name}</h2><dl><dt>Email</dt><dd>{user.email}</dd><dt>Role</dt><dd>{role.label}</dd><dt>Access</dt><dd>View your own workspace account and role-authorized tools.</dd></dl></div><div className={styles.signout}><WorkspaceActions/></div></section>
 </main></StaffFrame>
}