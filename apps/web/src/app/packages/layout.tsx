import { WishlistProvider } from '@/features/Wishlist'

export default function Layout({children}:{children:React.ReactNode}) {
  return <WishlistProvider>{children}</WishlistProvider>
}
