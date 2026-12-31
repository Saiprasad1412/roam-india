'use client'
import {useState} from 'react'

export function ShareTripButton({slug,title}:{slug:string;title:string}){
 const [notice,setNotice]=useState(''),[manual,setManual]=useState('')
 async function copy(){
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||slug.length>80)return
  const url=new URL('/packages/'+slug,location.origin).href
  try{await navigator.clipboard.writeText(url);setManual('');setNotice('Package link copied.')}
  catch{setManual(url);setNotice('Select and copy the package link.')}
 }
 return <div><button type="button" className="inline-flex min-h-11 items-center font-semibold text-brand underline" aria-label={'Share '+title} onClick={copy}>Share itinerary</button>{manual&&<input className="block max-w-full rounded border border-ink/30 p-2 text-sm" aria-label="Package share link" readOnly value={manual} onClick={event=>event.currentTarget.select()}/>}<span className="block text-xs text-muted" role="status">{notice}</span></div>
}