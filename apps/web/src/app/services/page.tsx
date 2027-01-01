import {redirect} from 'next/navigation'
import {legacyServicesHref} from '@/features/planToolRoutes'
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){return redirect(legacyServicesHref(await searchParams))}
