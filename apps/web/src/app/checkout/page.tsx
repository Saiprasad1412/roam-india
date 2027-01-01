import {BookingSandbox} from '@/features/BookingSandbox'
import {PackageCheckout} from '@/features/PackageCheckout'
import type {TourTier} from '../../../../../contracts/catalog'
import {notFound} from 'next/navigation'

export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const q=await searchParams
 if(q.package===undefined)return <BookingSandbox checkout/>
 const {package:slug,tier,meal,travelers,date}=q
 if(Object.keys(q).some(k=>!['package','tier','meal','travelers','date'].includes(k))||typeof slug!=='string'||! /^[a-z0-9][a-z0-9-]{0,79}$/.test(slug)||typeof tier!=='string'||!['Essential','Comfort','Luxury'].includes(tier)||
 !(meal==='included'||meal==='self-arranged')||(tier==='Essential'&&meal!=='included')||typeof travelers!=='string'||!/^([1-9]|1[0-2])$/.test(travelers)||(date!==undefined&&(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))))notFound()
 return <PackageCheckout initial={{package:slug,tier:tier as TourTier,meal,travelers:Number(travelers),date:date??''}}/>
}
