export type WorkspaceRole = 'admin'|'partner'|'finance'|'marketing'|'ops'|'support'
export type Capability<R extends WorkspaceRole = WorkspaceRole> = `workspace.${R}.self.read`
export interface WorkspaceIdentity {
  name:string
  email:string
  role:WorkspaceRole
  capability:Capability
}
