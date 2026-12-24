export const groups = [
  ['Explore and plan', [['/packages','Tour packages'],['/services','Local services'],['/planner','Trip planner'],['/emi','Savings planner'],['/wishlist','Wishlist']]],
  ['Organize a trip', [['/customize','Customize trip'],['/trips','My trips and demo checkout'],['/holds','Demo holds']]],
  ['Demo records and help', [['/bookings','Demo bookings'],['/payments','Test payment history'],['/reviews','Private demo reviews'],['/support','Local support']]],
  ['Manage account', [['#profile','Profile'],['/account/security','Security'],['/notifications','Notifications'],['/become-partner','Demo partner application']]]
] as const

export function customerReturn(search:string) {
  const values = new URLSearchParams(search).getAll('returnTo')
  if (values.length!==1) return '/account'
  const path = values[0]
  if (groups.some(([,links])=>links.some(([href])=>href.startsWith('/') && href===path))) return path
  if (/^\/(packages\/|customize\?package=)[a-z0-9][a-z0-9-]{0,79}$/.test(path)) return path
  if (/^\/(payments\?booking|support\?(id|booking)|bookings\?id|checkout\?draft|customize\?id)=[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(path)) return path
  return '/account'
}
