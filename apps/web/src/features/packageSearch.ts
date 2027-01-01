import {defaults,filters,type Criteria} from './tours'
export const PACKAGE_THEMES={coast:'Coast & water',nature:'Hills & nature',heritage:'Culture & heritage',food:'Food & coffee'} as const
export type PackageTheme=keyof typeof PACKAGE_THEMES|''
export const PACKAGE_ACTIVITIES={hike:'Guided hikes',canoe:'Canoe itinerary'} as const
export type PackageActivity=keyof typeof PACKAGE_ACTIVITIES|''
export type PackageCriteria=Criteria&{pickup:string;date:string;flex:string;theme:PackageTheme;activity:PackageActivity}
export type SearchState={criteria:PackageCriteria;page:number}
export const packageDefaults:PackageCriteria={...defaults,pickup:'',date:'',flex:'',theme:'',activity:''}
const validInteger=(v:string,max:number)=>/^[1-9]\d{0,8}$/.test(v)&&Number(v)<=max
export function validBudget(value:string){return value===''||validInteger(value,999999999)}
const safeText=(v:string)=>/[\u0000-\u001f]/.test(v)||v.length>100?'':v.trim()
type Input=URLSearchParams|Record<string,string|string[]|undefined>
function single(input:Input,key:string){
 if(input instanceof URLSearchParams){const values=input.getAll(key);return values.length===1?values[0]:''}
 return typeof input[key]==='string'?input[key] as string:''
}
export function packageDateBounds(now=Date.now()){
 const india=now+330*60000
 return {min:new Date(india+86400000).toISOString().slice(0,10),max:new Date(india+365*86400000).toISOString().slice(0,10)}
}
export function validPackageDate(value:string,now=Date.now()){
 if(value==='')return true
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||!Number.isFinite(Date.parse(value))||new Date(value).toISOString().slice(0,10)!==value)return false
 const bounds=packageDateBounds(now)
 return value>=bounds.min&&value<=bounds.max
}
export function parsePackageSearch(input:Input,now=Date.now()):SearchState{
 const get=(key:string)=>single(input,key)
 const destination=get('destination'),region=get('region'),sort=get('sort'),days=get('days'),budget=get('budget'),page=get('page'),dateInput=get('date'),theme=get('theme'),activity=get('activity')
 const date=validPackageDate(dateInput,now)?dateInput:''
 return {criteria:{...packageDefaults,q:safeText(get('q')),pickup:safeText(get('pickup')),date,flex:date&&get('flex')==='3'?'3':'',
  theme:Object.prototype.hasOwnProperty.call(PACKAGE_THEMES,theme)?theme as PackageTheme:'',
  activity:Object.prototype.hasOwnProperty.call(PACKAGE_ACTIVITIES,activity)?activity as PackageActivity:'',
  destination:/^[a-z0-9]+(-[a-z0-9]+)*$/.test(destination)&&destination.length<=80?destination:'',
  region:filters.region.options.some(([id])=>id===region)?region:'',
  sort:filters.sort.options.some(([id])=>id===sort)?sort:'',
  days:days==='long-weekend'||validInteger(days,365)?days:'',budget:validBudget(budget)?budget:''},
  page:validInteger(page,10000)?Number(page):1}
}
export function packageSearchQuery(state:SearchState){
 const params=new URLSearchParams()
 for(const [key,value] of Object.entries(state.criteria))if(value)params.set(key,value)
 if(state.page>1)params.set('page',String(state.page))
 return params
}
export function packageSearchPath(state:SearchState){
 const query=packageSearchQuery(state).toString()
 return '/packages'+(query?'?'+query:'')
}
export function normalizeSearch(state:SearchState){
 return parsePackageSearch(packageSearchQuery(state))
}
/** Quick control complements, never replaces, the exact whole-rupee field. */
export const MAX_QUICK_BUDGET=50500
export function budgetSliderValue(value:string){
 if(!value||!validBudget(value)||Number(value)>50000)return MAX_QUICK_BUDGET
 return Math.min(50000,Math.max(500,Math.round(Number(value)/500)*500))
}
export function sliderBudget(value:number){
 if(!Number.isInteger(value)||value<500||value>MAX_QUICK_BUDGET||value%500!==0)return undefined
 return value===MAX_QUICK_BUDGET?'':String(value)
}
/** Public destination choices come from the actual published catalogue. */
export type DestinationChoice={slug:string;region:string;place:string;packages:number}
export function parseDestinationChoices(value:unknown):{items:DestinationChoice[];more:boolean}{
 if(!value||typeof value!=='object')throw Error('Invalid destinations')
 const v=value as Record<string,unknown>
 if(!Array.isArray(v.items)||v.items.length>24||typeof v.more!=='boolean'||(v.more&&v.items.length===0))throw Error('Invalid destinations')
 const items=v.items.map(item=>{
   if(!item||typeof item!=='object'||typeof item.slug!=='string'||item.slug.length>80||!(/^[a-z0-9]+(-[a-z0-9]+)*$/).test(item.slug)||!filters.region.options.some(([key])=>key===item.region)||typeof item.place!=='string'||!item.place.trim()||!Number.isInteger(item.packages)||item.packages<1)throw Error('Invalid destination')
   return {slug:item.slug,region:item.region,place:item.place,packages:item.packages} as DestinationChoice
 })
 return {items,more:v.more}
}
export function mergeDestinationChoices(previous:DestinationChoice[],next:DestinationChoice[]){
 const bySlug=new Map(previous.map(item=>[item.slug,item]))
 next.forEach(item=>bySlug.set(item.slug,item))
 return [...bySlug.values()]
}
export function changeDiscoveryLocation(criteria:PackageCriteria,field:'region'|'destination',value:string,choices:DestinationChoice[]):SearchState{
 const next={...criteria}
 if(field==='region'){
   next.region=value
   if(value&&next.destination&&!choices.some(item=>item.slug===next.destination&&item.region===value))next.destination=''
 }else{
   next.destination=value
   const destination=choices.find(item=>item.slug===value)
   if(destination)next.region=destination.region
 }
 return normalizeSearch({criteria:next,page:1})
}
export function legacyDestinationIndex(page:unknown):string|null{
 return typeof page==='string'&&/^[1-9]\d{0,4}$/.test(page)&&Number(page)<=10000?'/packages#destination-choices':null
}
