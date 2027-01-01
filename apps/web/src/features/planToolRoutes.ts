import {packageSearchPath,parsePackageSearch} from './packageSearch'
type Params=Record<string,string|string[]|undefined>
const single=(params:Params,key:string)=>typeof params[key]==='string'?params[key] as string:''
const integer=(value:string,max:number)=>/^[1-9]\d{0,8}$/.test(value)&&Number(value)<=max
const slug=(value:string)=>value.length<=80&&/^[a-z0-9]+(-[a-z0-9]+)*$/.test(value)
export function legacyFinderHref(params:Params){
 const query=new URLSearchParams()
 for(const key of ['q','region','destination','pickup','days','date','sort','activity']){const v=single(params,key);if(v)query.set(key,v)}
 const theme=single(params,'theme')||single(params,'experience');if(theme)query.set('theme',theme)
 const budget=single(params,'budget'),travellers=single(params,'travelers')
 // Finder stored whole-group budgets. Explore uses price per traveller.
 if(integer(budget,999999999)){const count=integer(travellers,12)?Number(travellers):1;const per=Math.floor(Number(budget)/count);if(per>0)query.set('budget',String(per))}
 return packageSearchPath(parsePackageSearch(query))
}
/** Retired catalogue filters are not planning choices. Start a plain planner instead. */
export function legacyServicesHref(_params:Params){return '/customize'}
/** Old detail bookmarks retain their validated, optional planner preference. */
export function legacyServiceDetailHref(service:string){return slug(service)?'/customize?service='+encodeURIComponent(service):'/customize'}
export function legacyCostHref(params:Params){
 const query=new URLSearchParams({tool:'cost'}),pack=single(params,'package'),tier=single(params,'tier'),count=single(params,'travelers'),meal=single(params,'meal')
 if(slug(pack))query.set('calcPackage',pack)
 if(['Essential','Comfort','Luxury'].includes(tier))query.set('calcTier',tier)
 if(integer(count,12))query.set('calcTravelers',count)
 if(['included','self-arranged'].includes(meal))query.set('calcMeal',meal)
 return '/customize?'+query+'#trip-cost'
}
