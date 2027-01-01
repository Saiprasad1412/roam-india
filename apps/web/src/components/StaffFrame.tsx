'use client'
import {StaffText,StaffLocaleControl} from '@/features/StaffText'
import {usePathname} from 'next/navigation'
import type {WorkspaceRole} from '../../../../contracts/workspace'
import {brand} from '@/lib/brand'
import {staffRoles} from '@/features/dashboardSummary'
import styles from '@/features/DashboardEditorial.module.css'
const labels:Record<string,string>={'/workspace/admin/catalog':'Tour & group catalogue','/workspace/admin/partner-applications':'Partner applications','/workspace/partner/packages':'Package proposals','/workspace/finance/demo-report':'Booking report','/workspace/finance/test-reviews':'Test cancellation reviews','/workspace/marketing/demo-campaigns':'Campaign drafts','/workspace/ops/demo-fulfilment':'Fulfilment checklist','/workspace/support/demo-cases':'Local cases','/workspace/support/reviews':'Private review moderation'}
export function StaffFrame({role,children}:{role:WorkspaceRole;children:React.ReactNode}){
 const path=usePathname(),home='/workspace/'+role,info=staffRoles[role]
 return <div className="ri-staff" lang="en"><aside className={'ri-staff-bar '+styles.staffSidebar}><a className="ri-staff-brand" href={home}>{brand.name}<small><StaffText text={"Business workspace"}/></small></a><StaffLocaleControl/><div className={styles.sidebarRole}><span><StaffText text={"Authorized role"}/></span><strong><StaffText text={info.label}/></strong></div><nav aria-label={info.label+' workspace'}><a href={home} aria-current={path===home?'page':undefined}><StaffText text={"Overview"}/></a>{info.tasks.map(task=><a href={task.href} aria-current={path===task.href?'page':undefined} key={task.href}><StaffText text={labels[task.href]||task.title}/></a>)}<a href="/"><StaffText text={"Public marketplace"}/></a></nav><p className={styles.sidebarDisclaimer}>Role restricted · Demo records only. No live business or travel operations.</p></aside><div className="ri-staff-content">{children}</div></div>
}