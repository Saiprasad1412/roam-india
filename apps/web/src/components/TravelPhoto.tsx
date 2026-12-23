import { useState } from 'react'
import { Landscape } from './Landscape'

const scenes = {
  Kerala: ['kerala', 'object-center', 'Backwater cruises'],
  'Andhra Pradesh': ['araku-mist', 'object-center', 'Misty hills & coffee trails'],
  Telangana: ['hyderabad', 'object-center', 'Heritage & food walks'],
} as const

type Region = keyof typeof scenes

export function TravelPhoto({ region, hero = false }: { region: Region, hero?: boolean }) {
  const [failed, setFailed] = useState(false)
  const [file, crop] = hero && region === 'Kerala' ? ['kerala-hero', 'object-center'] : scenes[region]
  if (failed) return <Landscape region={region} hero={hero}/>
  return <img src={`/images/${file}.webp`} alt="" loading={hero ? 'eager' : 'lazy'}
    fetchPriority={hero ? 'high' : 'auto'} onError={() => setFailed(true)}
    className={`absolute inset-0 size-full object-cover ${crop}`}/>
}

export function DestinationCard({ region, place, select }: {
  region: Region
  place: string
  select: (region: Region) => void
}) {
  return <button className="group text-left" onClick={() => select(region)}>
    <span className="relative block aspect-[1.45] overflow-hidden rounded-xl">
      <TravelPhoto region={region}/>
    </span>
    <span className="mt-4 flex items-center justify-between gap-2 text-xl font-semibold tracking-tight lg:text-2xl">
      {region}
      <span aria-hidden="true" className="text-brand motion-safe:transition-transform group-hover:translate-x-1">→</span>
    </span>
    <span className="mt-1 block text-sm text-muted">{place} · {scenes[region][2]}</span>
    <span className="mt-3 block text-sm font-semibold text-brand group-hover:underline">View demo tours</span>
  </button>
}
