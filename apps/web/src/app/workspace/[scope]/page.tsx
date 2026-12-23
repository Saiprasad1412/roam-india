import { Workspace } from '@/features/Workspace'

export default async function Page({params}:{params:Promise<{scope:string}>}) {
  return <Workspace scope={(await params).scope}/>
}
