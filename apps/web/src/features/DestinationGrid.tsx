'use client'

import { useEffect, useState } from 'react'
import type { Destination } from '../../../../contracts/catalog'
import { DestinationCard } from '../components/TravelPhoto'

export function DestinationGrid({preview=false,page=1}:{preview?:boolean,page?:number}) {
  const [data,setData] = useState<{items:Destination[],more:boolean}>()
  const [error,setError] = useState(false)
  const [retry,refresh] = useState(0)
  useEffect(()=>{
    const controller = new AbortController()
    const {signal} = controller
    fetch('/api/destinations?page='+page+'&limit='+(preview?3:12),{signal,cache:'no-store'})
      .then(async response=>{
        if (!response.ok) throw Error()
        const result = await response.json()
        if (!signal.aborted) setData(result)
      }).catch(()=>{if (!signal.aborted) setError(true)})
    return ()=>controller.abort()
  },[page,preview,retry])
  if (error) return <p role="alert">Destinations unavailable. <button className="underline"
    onClick={()=>{setError(false);refresh(n=>n+1)}}>Retry</button></p>
  if (!data) return <p role="status">Loading destinations…</p>
  return <>
    {data.items.length ? <div className="mt-7 grid gap-6 md:grid-cols-3">
      {data.items.map(item=><DestinationCard key={item.slug} item={item}/>)}
    </div> : <p>No destinations on this page.</p>}
    <div className="mt-6 flex gap-6 text-brand underline">
      {page>1 && <a href={'?page='+(page-1)}>Previous destinations</a>}
      {data.more && page<10000 && <a href={preview?'/destinations':'?page='+(page+1)}>{preview?'All destinations':'Next destinations'}</a>}
    </div>
  </>
}
