import { notFound, redirect } from 'next/navigation'
import {legacyDestinationIndex} from '@/features/packageSearch'

/** The old index pagination is not package pagination; keep its valid URLs as entry points. */
export default async function Destinations({searchParams}:{searchParams:Promise<{page?:string|string[]}>}) {
 const {page='1'}=await searchParams
 const target=legacyDestinationIndex(page)
 if(!target)notFound()
 redirect(target)
}
