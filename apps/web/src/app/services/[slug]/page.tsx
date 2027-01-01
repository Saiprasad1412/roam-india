import {redirect} from 'next/navigation'
import {legacyServiceDetailHref} from '@/features/planToolRoutes'
export default async function Page({params}:{params:Promise<{slug:string}>}){redirect(legacyServiceDetailHref((await params).slug))}
