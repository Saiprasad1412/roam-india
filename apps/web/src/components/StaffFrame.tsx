'use client'
import {usePathname} from 'next/navigation'
import type {WorkspaceRole} from '../../../../contracts/workspace'
import {brand} from '@/lib/brand'
const links:Record<WorkspaceRole,readonly (readonly [string,string])[]> = {
 admin:[['/workspace/admin/catalog','Tour & group catalogue'],['/workspace/admin/partner-applications','Partner applications']],
 partner:[['/workspace/partner/packages','Package proposals']],
 finance:[['/workspace/finance/demo-report','Booking report'],['/workspace/finance/test-reviews','Test cancellation reviews']],
 marketing:[['/workspace/marketing/demo-campaigns','Campaign drafts']],
 ops:[['/workspace/ops/demo-fulfilment','Fulfilment checklist']],
 support:[['/workspace/support/demo-cases','Local cases'],['/workspace/support/reviews','Private review moderation']]
}
export function StaffFrame({role,children}:{role:WorkspaceRole;children:React.ReactNode}){
 const path=usePathname()
 const home='/workspace/'+role
 return <div className="ri-staff"><aside className="ri-staff-bar"><a className="ri-staff-brand" href={home}>{brand.name}<small>Operations workspace</small></a><p className="ri-eyebrow mt-6">{role} role</p><nav aria-label="Workspace"><a href={home} aria-current={path===home?'page':undefined}>Overview</a>{links[role].map(([href,label])=><a href={href} aria-current={path===href?'page':undefined} key={href}>{label}</a>)}<a href="/">Public marketplace</a></nav><p className="text-xs text-muted mt-8">Role restricted · Demo</p></aside><div className="ri-staff-content">{children}</div></div>
}
