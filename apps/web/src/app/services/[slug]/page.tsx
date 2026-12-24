import { ServiceDetail } from '@/features/Services'

export default async function Page({params}:{params:Promise<{slug:string}>}) {
  return <ServiceDetail slug={(await params).slug}/>
}
