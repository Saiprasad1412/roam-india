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
