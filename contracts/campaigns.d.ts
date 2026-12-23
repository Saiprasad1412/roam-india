export interface CampaignFields {
  title:string
  category:'Nature'|'Heritage'|'Backwaters'
  objective:'Discovery'|'Trip inspiration'
  channel:'Website'|'Email'|'Social'
  copy_text:string
  planned:string|null
}
export interface Campaign extends CampaignFields {
  id:string
  revision:number
  demo:true
  updated_at:string
  status:'draft'|'ready-for-local-review'|'archived'
}
