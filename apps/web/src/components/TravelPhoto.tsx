'use client'
import {LineIcon} from './LineIcon'

import type { Destination } from '../../../../contracts/catalog'
import { money } from '../features/tours'
import { useState } from 'react'
import { travelImageSources } from '../lib/travelImageSources'

const scenes = {
  Kerala: ['kerala', 'object-center', 'Backwater cruises'],
  'Andhra Pradesh': ['araku-mist', 'object-center', 'Misty hills & coffee trails'],
  Karnataka: ['gokarna', 'object-center', 'Coast & heritage'],
  'Tamil Nadu': ['madurai', 'object-center', 'Temples & hill country'],
  Telangana: ['hyderabad', 'object-center', 'Heritage & food walks'],
} as const

type Region = keyof typeof scenes

const descriptions:Record<string,string>={alappuzha:"Backwater cruises",araku:"Valley walks & coffee",hyderabad:"Heritage & food walks",gokarna:"Coastal beaches & temples",mysuru:"Palaces & Coorg hills",warangal:"Fort & temple heritage",vizag:"Coast & valley",munnar:"Tea country & hill roads",madurai:"Temples & hill escapes",rameswaram:"Coastal temple routes",bhadrachalam:"Godavari pilgrimage & river routes",ooty:"Nilgiri gardens & rail",kodaikanal:"Lakes, woodland & hill views",hampi:"Vijayanagara heritage",vijayawada:"Krishna river & coastal circuits",nandyal:"Rayalaseema pilgrimage"}
const destinationImages:Record<string,string>={alappuzha:'kerala',araku:'araku-mist',hyderabad:'hyderabad',gokarna:'murudeshwar',mysuru:'mysuru',vizag:'vizag',warangal:'warangal',munnar:'munnar',madurai:'madurai',rameswaram:'rameswaram',bhadrachalam:'bhadrachalam-temple',ooty:'ooty-botanical',kodaikanal:'kodaikanal-lake',hampi:'hampi-chariot',vijayawada:'prakasam-barrage',nandyal:'mahanandi'}
export function TravelPhoto({ region, destination, imageKey, hero = false, sizes }: { region: Region, destination?:string, imageKey?:string|null, hero?: boolean; sizes?:string }) {
  const [failed, setFailed] = useState(false)
  const [fallback,crop] = hero && region === 'Kerala' ? ['kerala-hero','object-center'] : scenes[region]
  const file=imageKey || (destination ? destinationImages[destination] : fallback)
  const placeholder=<div aria-hidden="true" className="absolute inset-0 bg-gradient-to-br from-[#064e45] via-[#397f70] to-[#b4d4c0]"/>
  if (failed||!file)return placeholder
  return <>{placeholder}<img {...travelImageSources(file)} sizes={sizes||(hero?"100vw":"(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 33vw")} decoding={hero?"sync":"async"} alt="" loading={hero ? 'eager' : 'lazy'}
    fetchPriority={hero ? 'high' : 'auto'} onError={() => setFailed(true)}
    className={`absolute inset-0 size-full object-cover ${crop}`}/></>
}


const photos = new Map<string,Region>([['alappuzha','Kerala'],['araku','Andhra Pradesh'],['hyderabad','Telangana'],['warangal','Telangana'],['vizag','Andhra Pradesh'],['munnar','Kerala'],['gokarna','Karnataka'],['mysuru','Karnataka'],['madurai','Tamil Nadu'],['rameswaram','Tamil Nadu'],['bhadrachalam','Telangana'],['ooty','Tamil Nadu'],['kodaikanal','Tamil Nadu'],['hampi','Karnataka'],['vijayawada','Andhra Pradesh'],['nandyal','Andhra Pradesh']])

export function DestinationCard({item,browseTours=false}:{item:Destination;browseTours?:boolean}) {
  const region = photos.get(item.slug)
  return <a className="ri-destination-card group block" href={browseTours?'/packages?destination='+encodeURIComponent(item.slug):'/destinations/'+item.slug}>
    {region && <span className="relative block aspect-[1.55] overflow-hidden">
      <TravelPhoto region={region} destination={item.slug} sizes="(max-width:760px) 45vw, (max-width:1200px) 33vw, 19vw"/>
    </span>}
    <span className="ri-card-body"><span className="flex items-center justify-between gap-2 text-xl font-semibold tracking-tight lg:text-2xl">
      {item.place}
      <LineIcon name="arrow-right" size={18} className="ri-arrow motion-safe:transition-transform group-hover:translate-x-1"/>
    </span>
    <span className="mt-1 block text-sm text-muted">{item.region} · {descriptions[item.slug]||'Explore local tours'}</span>
    <span className="mt-3 block text-sm font-semibold text-brand group-hover:underline">
      {item.packages} demo {item.packages===1?'tour':'tours'} · From {money(item.minimum)} per person
    </span></span>
  </a>
}

export function DestinationPhoto({slug}:{slug:string}) {
  const region = photos.get(slug)
  return region ? <div className="relative my-6 aspect-[2] overflow-hidden rounded-xl">
    <TravelPhoto region={region} destination={slug}/>
  </div> : null
}
