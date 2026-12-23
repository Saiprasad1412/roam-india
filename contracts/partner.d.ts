export type Service = 'Tour packages'|'Hotel'|'Transport'|'Guide'|'Restaurant'
export type ApplicationStatus = 'draft'|'submitted'|'withdrawn'
export interface ApplicationFields {
  organization:string
  region:string
  services:Service[]
  profile:string
}
export interface PartnerApplication extends ApplicationFields {
  id:string
  status:ApplicationStatus
  revision:number
  updated_at:string
  decision:ReviewDecision|null
}
export type ReviewDecision = 'request_revisions'|'simulated_accepted'|'simulated_declined'
export type ReviewProfile = ApplicationFields & Pick<PartnerApplication,'id'|'revision'|'decision'>
