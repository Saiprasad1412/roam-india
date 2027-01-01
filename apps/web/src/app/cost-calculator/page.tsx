import {redirect} from 'next/navigation'
import {legacyCostHref} from '@/features/planToolRoutes'
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){return redirect(legacyCostHref(await searchParams))}
