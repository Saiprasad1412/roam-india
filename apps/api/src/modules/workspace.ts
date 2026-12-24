import type { Capability, WorkspaceRole } from '../../../../contracts/workspace.js'

export const capabilities = {
  admin:'workspace.admin.self.read',
  partner:'workspace.partner.self.read',
  finance:'workspace.finance.self.read',
  marketing:'workspace.marketing.self.read',
  ops:'workspace.ops.self.read',
  support:'workspace.support.self.read',
} as const satisfies { [R in WorkspaceRole]: Capability<R> }

export function isWorkspaceRole(role:unknown):role is WorkspaceRole {
  return typeof role==='string' && Object.hasOwn(capabilities,role)
}

export function workspaceAccess(role:unknown, scope:unknown) {
  if (!isWorkspaceRole(role) || !isWorkspaceRole(scope)) return false
  return capabilities[role]===capabilities[scope]
}

export const partnerReviewCapability = 'workspace.admin.partner-applications.review' as const

export function canReview(role:unknown, capability:unknown) {
  return workspaceAccess(role,'admin') && capability===partnerReviewCapability
}

export const proposalCapability = 'workspace.partner.packages.manage-own' as const

export function canPropose(role:unknown, capability:typeof proposalCapability) {
  return workspaceAccess(role,'partner') && capability===proposalCapability
}

export const financeReportCapability = 'workspace.finance.demo-report.read' as const

export function canReadDemoReport(role:unknown, capability:typeof financeReportCapability) {
  return workspaceAccess(role,'finance') && capability===financeReportCapability
}

export const fulfilmentCapability = 'workspace.ops.demo-fulfilment.check' as const

export function canManageFulfilment(role:unknown, capability:typeof fulfilmentCapability) {
  return workspaceAccess(role,'ops') && capability===fulfilmentCapability
}
export const caseCapability = 'workspace.support.demo-cases.handle-own' as const
export function canHandleCases(role:unknown, capability:unknown) {
  return workspaceAccess(role,'support') && capability===caseCapability
}


export const campaignCapability = 'workspace.marketing.demo-campaigns.manage-own' as const
export function canManageCampaigns(role:unknown, capability:unknown) {
  return workspaceAccess(role,'marketing') && capability===campaignCapability
}


export const testReviewCapability = 'workspace.finance.test-reviews.resolve' as const
export function canReviewTests(role:unknown, capability:unknown) {
  return workspaceAccess(role,'finance') && capability===testReviewCapability
}


export const moderationCapability = 'workspace.support.reviews.moderate' as const
export function canModerate(role:unknown, capability:unknown) {
  return workspaceAccess(role,'support') && capability===moderationCapability
}
