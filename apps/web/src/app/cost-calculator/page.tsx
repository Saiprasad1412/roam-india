import {TripCostCalculator} from '@/features/TripCostCalculator'
import {previewMetadata} from '@/lib/previewMetadata'
export const metadata=previewMetadata('Complete Trip Cost Calculator','Estimate package and additional group expenses with transparent unknowns.','/cost-calculator')
export default function Page(){return <TripCostCalculator/>}
