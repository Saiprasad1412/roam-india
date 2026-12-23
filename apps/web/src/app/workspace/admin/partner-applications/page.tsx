import { Workspace } from '@/features/Workspace'
import { ReviewQueue } from '@/features/ReviewQueue'

export default function Page() {
  return <Workspace scope="admin"><ReviewQueue/></Workspace>
}
