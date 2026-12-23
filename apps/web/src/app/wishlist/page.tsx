import { WishlistProvider, SavedTrips } from '@/features/Wishlist'

export default function Page() {
  return <WishlistProvider><SavedTrips/></WishlistProvider>
}
