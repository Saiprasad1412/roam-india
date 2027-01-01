'use client'
import {usePathname} from 'next/navigation'
import {useLocale} from '@/lib/locale'
import {shellText} from '@/lib/shellLocale'
import './account-section.css'

const links=[['/account','Trip dashboard'],['/trips','Saved trip plans'],['/bookings','My reservations'],['/holds','Temporary holds'],['/wishlist','Wishlist'],['/account/security','Settings']] as const
export function AccountSectionNav(){
 const pathname=usePathname(),{locale}=useLocale()
 return <nav className="ri-account-section-nav" aria-label={shellText('Account options',locale)}>
  {links.map(([href,label])=><a key={href} href={href} aria-current={pathname===href?'page':undefined}>{shellText(label,locale)}</a>)}
 </nav>
}