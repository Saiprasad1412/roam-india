import {previewMetadata} from '@/lib/previewMetadata'
export const metadata=previewMetadata('South India Tour Packages','Compare illustrative curated itineraries and travel styles.','/packages')
import { WishlistProvider } from '@/features/Wishlist'

export default function Layout({children}:{children:React.ReactNode}) {
  return <WishlistProvider>{children}</WishlistProvider>
}
