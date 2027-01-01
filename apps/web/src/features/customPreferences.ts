import type {CustomPreferences} from '../../../../contracts/trips'
export const vehiclePlanning={sedan:{capacity:4,rate:3300},suv:{capacity:6,rate:4600},minibus:{capacity:10,rate:6800}} as const
export const defaultCustomPreferences:CustomPreferences={roomOccupancy:2,roomCount:null,vehicleType:'sedan',vehicleCount:null,pickup:'route',return:'route',originCity:null,budget:null}
export const doorRequested=(p:CustomPreferences)=>p.pickup==='door'||p.return==='door'
export function cleanCustomPreferences(p:CustomPreferences,services:readonly string[],transport:string,days:number):CustomPreferences{
 const privateTransport=services.includes('transport')&&transport==='Private'
 return {...p,roomCount:services.includes('stay')&&days>1?p.roomCount:null,vehicleCount:privateTransport?p.vehicleCount:null,
  pickup:privateTransport?p.pickup:'route',return:privateTransport?p.return:'route',originCity:privateTransport&&doorRequested(p)?p.originCity?.trim()||null:null}
}
export function customPreferenceError(p:CustomPreferences,days:number,n:number,services:readonly string[],transport:string):string{
 const clean=cleanCustomPreferences(p,services,transport,days)
 const validCount=(value:number|null,capacity:number)=>value===null||Number.isInteger(value)&&value>=1&&value<=12&&value*capacity>=n
 if(!validCount(clean.roomCount,clean.roomOccupancy))return 'Room count must cover all travelers (1–12 rooms).'
 if(!validCount(clean.vehicleCount,vehiclePlanning[clean.vehicleType].capacity))return 'Vehicle count must cover all travelers (1–12 vehicles).'
 if(doorRequested(clean)&&(!clean.originCity||clean.originCity.length>100||/[\u0000-\u001f\u007f]/.test(clean.originCity)))return 'Enter a pickup/return city or locality, not a home address.'
 if(clean.budget!==null&&(!Number.isInteger(clean.budget)||clean.budget<1000||clean.budget>10000000))return 'Enter a group budget between ₹1,000 and ₹1,00,00,000.'
 return ''
}
export function tripDayDate(date:string,offset:number):string{
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isInteger(offset)||offset<0||offset>13)return ''
 const parsed=new Date(date+'T00:00:00Z')
 if(!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==date)return ''
 parsed.setUTCDate(parsed.getUTCDate()+offset)
 return parsed.toISOString().slice(0,10)
}
// Only explicit allowlisted non-address scalar values may cross guest sign-in.
export function guestCustomPreferences(value:unknown):CustomPreferences|null{
 if(!value||typeof value!=='object'||Array.isArray(value))return null
 const p=value as CustomPreferences
 const count=(x:unknown)=>typeof x==='number'&&Number.isInteger(x)&&x>=1&&x<=12?x:null
 return {roomOccupancy:[1,2,3,4].includes(p.roomOccupancy)?p.roomOccupancy:2,roomCount:count(p.roomCount),
  vehicleType:Object.hasOwn(vehiclePlanning,p.vehicleType)?p.vehicleType:'sedan',vehicleCount:count(p.vehicleCount),
  pickup:p.pickup==='door'?'door':'route',return:p.return==='door'?'door':'route',originCity:null,
  budget:Number.isInteger(p.budget)&&p.budget!>=1000&&p.budget!<=10000000?p.budget:null}
}
