import { Browse, type BrowseProps } from '@/features/Services'

export default function Page({searchParams}:BrowseProps) {
  return <Browse searchParams={searchParams} kind="restaurants"/>
}
