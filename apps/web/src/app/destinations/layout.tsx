import {WishlistProvider} from '@/features/Wishlist'
import {previewMetadata} from '@/lib/previewMetadata'
export const metadata=previewMetadata('South India Destination Guides','Explore the five South Indian regions and discover route highlights.','/destinations')
export default function Layout({children}:{children:React.ReactNode}){return <WishlistProvider>{children}</WishlistProvider>}
