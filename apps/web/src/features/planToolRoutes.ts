import {packageSearchPath,parsePackageSearch} from './packageSearch'
type Params=Record<string,string|string[]|undefined>
const single=(params:Params,key:string)=>typeof params[key]==='string'?params[key] as string:''
const integer=(value:string,max:number)=>/^[1-9]\d{0,8}$/.test(value)&&Number(value)<=max
const slug=(value:string)=>value.length<=80&&/^[a-z0-9]+(-[a-z0-9]+)*$/.test(value)
const safeText=(value:string)=>value.length<=100&&!/[\u0000-\u001f]/.test(value)?value.trim():''
export function legacyFinderHref(params:Params){
 const query=new URLSearchParams()
 for(const key of ['q','region','destination','pickup','days','date','sort','activity']){const v=single(params,key);if(v)query.set(key,v)}
 const theme=single(params,'theme')||single(params,'experience');if(theme)query.set('theme',theme)
 const budget=single(params,'budget'),travellers=single(params,'travelers')
 // Finder stored whole-group budgets. Explore uses price per traveller.
 if(integer(budget,999999999)){const count=integer(travellers,12)?Number(travellers):1;const per=Math.floor(Number(budget)/count);if(per>0)query.set('budget',String(per))}
 return packageSearchPath(parsePackageSearch(query))
}
const kinds=['hotels','restaurants','transport','guides']
export function legacyServicesHref(params:Params){
 const query=new URLSearchParams(),kind=single(params,'type'),destination=single(params,'destination'),q=safeText(single(params,'q')),page=single(params,'page'),budget=single(params,'budget')
 if(kinds.includes(kind))query.set('serviceKind',kind)
 if(slug(destination))query.set('serviceDestination',destination)
 if(q)query.set('serviceQ',q)
 if(integer(page,10000))query.set('servicePage',page)
 if(kinds.includes(kind)&&integer(budget,999999999))query.set('serviceBudget',budget)
 query.set('tool','services')
 return '/customize?'+query+'#trip-services'
}
export function legacyCostHref(params:Params){
 const query=new URLSearchParams({tool:'cost'}),pack=single(params,'package'),tier=single(params,'tier'),count=single(params,'travelers'),meal=single(params,'meal')
 if(slug(pack))query.set('calcPackage',pack)
 if(['Essential','Comfort','Luxury'].includes(tier))query.set('calcTier',tier)
 if(integer(count,12))query.set('calcTravelers',count)
 if(['included','self-arranged'].includes(meal))query.set('calcMeal',meal)
 return '/customize?'+query+'#trip-cost'
}
