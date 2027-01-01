import {TravelCollections} from '@/features/TravelCollections'
import {previewMetadata} from '@/lib/previewMetadata'
export const metadata=previewMetadata('Travel collections','Private organized public travel ideas.','/collections')
export default function Page(){return <TravelCollections/>}
