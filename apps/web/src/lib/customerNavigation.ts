import {parsePackageSearch,packageSearchPath,packageSearchQuery} from '../features/packageSearch'
export const groups = [
  ['Explore and plan', [['/packages','Tour packages'],['/group-departures','Group trips'],['/emi','Savings planner'],['/collaborate','Trip Planning Circle'],['/collections','Travel collections']]],
  ['Organize a trip', [['/customize','Plan a Trip'],['/trips','My trips and demo checkout'],['/holds','Demo holds']]],
  ['Demo records and help', [['/bookings','Demo bookings'],['/payments','Test payment history'],['/reviews','Private demo reviews'],['/support','Local support']]],
  ['Manage account', [['#profile','Profile'],['/wishlist','Wishlist'],['/account/security','Security'],['/account/privacy','Privacy & data'],['/notifications','Notifications'],['/become-partner','Demo partner application']]]
] as const

export function customerReturn(search:string) {
  const values = new URLSearchParams(search).getAll('returnTo')
  if (values.length!==1) return '/account'
  const path = values[0]
  if(path==='/planner')return '/packages'
  if(['/services','/cost-calculator','/hotels','/restaurants','/transport','/guides'].includes(path))return '/customize'
  if (groups.some(([,links])=>links.some(([href])=>href.startsWith('/') && href===path))) return path
  // Only preserve canonical public catalogue filters; never allow arbitrary return parameters.
  if(path.startsWith('/packages?')&&path.length<=1000&&!path.includes('#')){
    const input=new URLSearchParams(path.slice('/packages?'.length)),state=parsePackageSearch(input),canonical=packageSearchQuery(state)
    const entries=[...input.entries()]
    if(entries.length>0&&entries.length===canonical.size&&entries.every(([key,value])=>input.getAll(key).length===1&&canonical.get(key)===value))return packageSearchPath(state)
    return '/account'
  }
  if (/^\/packages\/[a-z0-9][a-z0-9-]{0,79}$/.test(path)) return path
  if (/^\/packages\/[a-z0-9][a-z0-9-]{0,79}\?tier=(Essential|Comfort|Luxury)&travelers=([1-9]|1[0-2])&departure=[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}#departures$/.test(path)) return path
  if (/^\/group-departures\/[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(path)) return path
  if (/^\/customize\?package=[a-z0-9][a-z0-9-]{0,79}(&tier=(Essential|Comfort|Luxury))?(&start=(meetup|door))?(&date=[0-9]{4}-[0-9]{2}-[0-9]{2})?(&travelers=([1-9]|1[0-2]))?(&meal=(included|self-arranged))?$/.test(path)) return path
  if (/^\/customize\?from=[a-z0-9]+(?:-[a-z0-9]+)*(&travelers=([1-9]|1[0-2]))?$/.test(path)&&new URLSearchParams(path.slice(11)).get("from")!.length<=80) return path
  if (/^\/customize\?service=[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path)&&path.length<=99) return path
  if (/^\/payments\?(booking=[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}&)?kind=(simulator|gateway)$/.test(path))return path
if (/^\/(payments\?booking|support\?(id|booking)|bookings\?id|checkout\?draft|customize\?id)=[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(path)) return path
  if (/^\/checkout\?package=[a-z0-9][a-z0-9-]{0,79}&tier=(Essential|Comfort|Luxury)&meal=(included|self-arranged)&travelers=([1-9]|1[0-2])(&date=[0-9]{4}-[0-9]{2}-[0-9]{2})?$/.test(path)) return path.includes('tier=Essential&meal=self-arranged')?'/account':path
  return '/account'
}



