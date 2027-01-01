'use client'
import {usePathname} from 'next/navigation'
import {brand} from '@/lib/brand'
import {preferredScrollBehavior} from '@/lib/motionPreference'
import {useLocale} from '@/lib/locale'
import {shellText} from '@/lib/shellLocale'
import './footer.css'
const groups=[
 {title:'Company',links:[['About Roam India','/about'],['Become a Partner','/become-partner'],['Contact Support','/support']]},
 {title:'Explore',links:[['Destinations','/destinations'],['Tour Packages','/packages'],['Join a Trip','/group-departures'],['Travel Services','/services'],['Weekend Getaways','/packages?days=2']]},
 {title:'Plan & Manage',links:[['Trip Finder','/planner'],['Plan My Trip','/customize'],['Trip Cost Calculator','/cost-calculator'],['My Trips','/trips'],['Travel Collections','/collections'],['Trip Planning Circle','/collaborate'],['Wishlist','/wishlist'],['My Account','/account']]},
 {title:'Help & Information',links:[['Help Centre','/help'],['Cancellation & refund','/terms#cancellation'],['Privacy Policy','/privacy'],['Cookie information','/privacy#cookies'],['Preview Terms','/terms'],['Photo Credits','/photo-credits']]}
] as const
export function Footer(){
 const pathname=usePathname()
 const {locale}=useLocale(),tr=(label:string)=>shellText(label,locale)
 if(pathname.startsWith('/workspace'))return <footer className="ri-staff-footer" lang={locale} aria-label={tr("Workspace information")}><span>Roam India · Workspace</span><nav aria-label={tr("Workspace footer")}><a href="/workspace">{tr("Workspace")}</a><a href="/help">{tr("Help")}</a><a href="/privacy">{tr("Privacy")}</a><a href="/terms">{tr("Terms")}</a></nav></footer>
 return <footer className="ri-global-footer ri-footer-v2" lang={locale} aria-label={tr("Site footer")}><div className="ri-global-footer-inner">
  <div className="ri-footer-top"><div className="ri-footer-brand"><a href="/" aria-label={tr(brand.name+' home')}><span className="ri-footer-mark"><svg width="30" height="30" viewBox="0 0 38 36" aria-hidden="true"><circle cx="23" cy="12" r="9" fill="#efbb80"/><path d="M1 23Q11 1 21 19L28 14L37 23ZM2 27Q11 23 20 27T36 27M7 32Q13 29 20 32T32 32" fill="#fff" stroke="#fff" strokeWidth="2"/></svg></span>{brand.name}</a><p>{tr("Explore South India's coastlines, hills and living heritage. Build a travel plan that is right for you.")}</p><a className="ri-footer-cta" href="/packages">{tr("Search trips")}</a></div>
  {groups.map(group=><nav aria-label={tr(group.title)} key={group.title}><h2 className="ri-footer-desktop-heading">{tr(group.title)}</h2><details className="ri-footer-mobile-group"><summary>{tr(group.title)}<span aria-hidden="true">+</span></summary><div>{group.links.map(([label,href])=><a key={href} href={href}>{tr(label)}</a>)}</div></details><div className="ri-footer-desktop-links">{group.links.map(([label,href])=><a key={href} href={href}>{tr(label)}</a>)}</div></nav>)}</div>
  <div className="ri-footer-bottom"><p><strong>© Roam India</strong> · {tr("Travel planning preview. Illustrative rates and fictional departures; no real bookings or charges.")}</p><button type="button" className="ri-footer-top-button" onClick={()=>{window.scrollTo({top:0,behavior:preferredScrollBehavior()});document.querySelector<HTMLElement>('.ri-brand')?.focus({preventScroll:true})}}>{tr("Back to top")} <span aria-hidden="true">↑</span></button></div>
 </div></footer>
}
