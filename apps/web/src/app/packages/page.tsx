import { PackageBrowser } from '@/features/PackageBrowser'
import {parsePackageSearch} from '@/features/packageSearch'
import { brand } from '@/lib/brand'

export const metadata = { title: 'Tour packages · ' + brand.name }

export default async function Packages({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const initial=parsePackageSearch(await searchParams)
  return <PackageBrowser initial={initial}/>
}
