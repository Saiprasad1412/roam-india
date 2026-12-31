'use client'
import {usePathname} from 'next/navigation'
import {brand} from '@/lib/brand'
import './footer.css'
const groups=[
 {title:'Discover',links:[['Destinations','/destinations'],['Tour packages','/packages'],['Group journeys','/group-departures'],['Trip finder','/planner'],['Local services','/services']]},
 {title:'Plan & manage',links:[['Customize your trip','/customize'],['My trips','/trips'],['Wishlist','/wishlist'],['My account','/account'],['Become a partner','/become-partner']]},
 {title:'Help & information',links:[['Help center','/help'],['Contact support','/support'],['Privacy information','/privacy'],['Planning preview terms','/terms'],['Photography credits','/photo-credits']]}
] as const
export function Footer(){
 const pathname=usePathname()
 if(pathname.startsWith('/workspace'))return <footer className="ri-staff-footer" aria-label="Workspace information"><span>Roam India · Local workspace</span><nav aria-label="Workspace footer"><a href="/workspace">Workspace</a><a href="/help">Help</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a></nav></footer>
 return <footer className="ri-global-footer" aria-label="Site footer"><div className="ri-global-footer-inner">
  <div className="ri-footer-top"><div className="ri-footer-brand"><a href="/" aria-label={brand.name+' home'}><span className="ri-footer-mark"><svg width="30" height="30" viewBox="0 0 38 36" aria-hidden="true"><circle cx="23" cy="12" r="9" fill="#efbb80"/><path d="M1 23Q11 1 21 19L28 14L37 23ZM2 27Q11 23 20 27T36 27M7 32Q13 29 20 32T32 32" fill="#fff" stroke="#fff" strokeWidth="2"/></svg></span>{brand.name}</a><p>Thoughtfully planned journeys through South India's coastlines, hills and living heritage.</p><a className="ri-footer-cta" href="/packages">Find your next journey <span aria-hidden="true">↗</span></a></div>
  {groups.map(group=><nav aria-label={group.title+' footer links'} key={group.title}><h2>{group.title}</h2>{group.links.map(([label,href])=><a key={href} href={href}>{label}</a>)}</nav>)}</div>
  <div className="ri-footer-bottom"><p><strong>Roam India</strong> · Travel planning preview. Illustrative rates and fictional departures; no real bookings or charges.</p></div>
 </div></footer>
}