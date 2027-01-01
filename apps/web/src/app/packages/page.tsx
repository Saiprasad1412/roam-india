import { PackageBrowser } from '@/features/PackageBrowser'
import {parsePackageSearch} from '@/features/packageSearch'

export const metadata = { title: 'Roam India' }

export default async function Packages({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const initial=parsePackageSearch(await searchParams)
  return <PackageBrowser initial={initial}/>
}
