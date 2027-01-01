import {WishlistProvider} from '@/features/Wishlist'
import {previewMetadata} from '@/lib/previewMetadata'
export const metadata=previewMetadata('Trip Finder','Find catalogue trips by travel style, duration, origin and budget.','/planner')
export default function Layout({children}:{children:React.ReactNode}){return <WishlistProvider>{children}</WishlistProvider>}
