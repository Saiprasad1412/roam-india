import {redirect} from 'next/navigation'
import {legacyFinderHref} from '@/features/planToolRoutes'
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){return redirect(legacyFinderHref(await searchParams))}
