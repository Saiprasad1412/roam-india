import { TripPlanner } from '@/features/TripPlanner'
import {PlanExtras} from '@/features/PlanExtras'
export const metadata={title:'Roam India'}
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
 const params=await searchParams
 const tool=params.tool==='services'||params.tool==='cost'?params.tool:undefined
 return <TripPlanner editing><PlanExtras initialTool={tool}/></TripPlanner>
}
