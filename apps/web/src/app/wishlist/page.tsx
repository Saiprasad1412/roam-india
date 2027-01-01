import { WishlistProvider } from '@/features/Wishlist'
import { SavedTrips } from '@/features/SavedTrips'

export default function Page() {
  return <WishlistProvider><SavedTrips/></WishlistProvider>
}
