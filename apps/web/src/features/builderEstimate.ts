import type {CustomPreferences} from '../../../../contracts/trips'
import {vehiclePlanning,customPreferenceError} from './customPreferences'
type Service='stay'|'meals'|'transport'|'activities'
export function builderEstimate(input:{days:number;travelers:number;services:Service[];stay:string;transport:string;preferences?:CustomPreferences|null}){
 const {days,travelers:n}=input
 if(!Number.isInteger(days)||days<1||days>14||!Number.isInteger(n)||n<1||n>12)return null
 const room=input.stay==='Lodge'?1100:input.stay==='Homestay'?1500:2100
 const p=input.preferences
 if(p&&customPreferenceError(p,days,n,input.services,input.transport))return null
 const vehicle=vehiclePlanning[p?.vehicleType??'sedan']
 const selected=new Set(input.services)
 const breakdown={stay:selected.has('stay')?(p?.roomCount??Math.ceil(n/(p?.roomOccupancy??2)))*room*(days-1):0,meals:selected.has('meals')?600*n*days:0,transport:selected.has('transport')?(input.transport==='Self-arranged'?0:input.transport==='Private'?(p?.vehicleCount??Math.ceil(n/vehicle.capacity))*vehicle.rate*days:850*n*days):0,activities:selected.has('activities')?400*n*days:0}
 const subtotal=Object.values(breakdown).reduce((a,b)=>a+b,0)
 return {low:Math.ceil(subtotal*.85/100)*100,high:Math.ceil(subtotal*1.25/100)*100,breakdown}
}
export function doorEstimate(travelers:number,band:string){
 if(!Number.isInteger(travelers)||travelers<1||travelers>12)return null
 const km:Record<string,[number,number]>={local:[5,30],regional:[30,150],intercity:[150,350],long:[350,700]}
 const range=km[band];if(!range)return null
 const cars=Math.ceil(travelers/4)
 return {low:Math.ceil(Math.max(900,range[0]*2*12)*cars/100)*100,high:Math.ceil(Math.max(1500,range[1]*2*20)*cars/100)*100}
}