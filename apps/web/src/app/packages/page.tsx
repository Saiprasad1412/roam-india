import { PackageBrowser } from '@/features/PackageBrowser'
import { defaults, filters } from '@/features/tours'
import { brand } from '@/lib/brand'

export const metadata = { title: 'Tour packages · ' + brand.name }

export default async function Packages({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const initial = { ...defaults, destination: typeof params.destination==='string' ? params.destination : '', q: typeof params.q === 'string' ? params.q : '' }
  for (const key of Object.keys(filters) as (keyof typeof filters)[]) {
    const value = params[key]
    if (typeof value === 'string' && filters[key].options.some(([id]) => id === value)) initial[key] = value
  }
  return <PackageBrowser initial={initial}/>
}
