import {PlanningCircles} from '@/features/PlanningCircles'
import {previewMetadata} from '@/lib/previewMetadata'
export const metadata=previewMetadata('Trip Planning Circle','Private group travel idea planning, not actual bookings.','/collaborate')
export default function Page(){return <PlanningCircles/>}
