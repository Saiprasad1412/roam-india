'use client'

import type { Destination } from '../../../../contracts/catalog'
import { money } from '../features/tours'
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


const photos = new Map<string,Region>([['alappuzha','Kerala'],['araku','Andhra Pradesh'],['hyderabad','Telangana']])

export function DestinationCard({item}:{item:Destination}) {
  const region = photos.get(item.slug)
  return <a className="group block" href={'/destinations/'+item.slug}>
    {region && <span className="relative block aspect-[1.45] overflow-hidden rounded-xl">
      <TravelPhoto region={region}/>
    </span>}
    <span className="mt-4 flex items-center justify-between gap-2 text-xl font-semibold tracking-tight lg:text-2xl">
      {item.region}
      <span aria-hidden="true" className="text-brand motion-safe:transition-transform group-hover:translate-x-1">→</span>
    </span>
    <span className="mt-1 block text-sm text-muted">{item.place}{region && ' · '+scenes[region][2]}</span>
    <span className="mt-3 block text-sm font-semibold text-brand group-hover:underline">
      {item.packages} demo {item.packages===1?'tour':'tours'} · From {money(item.minimum)} per person
    </span>
  </a>
}

export function DestinationPhoto({slug}:{slug:string}) {
  const region = photos.get(slug)
  return region ? <div className="relative my-6 aspect-[2] overflow-hidden rounded-xl">
    <TravelPhoto region={region}/>
  </div> : null
}
