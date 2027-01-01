import type { Metadata } from 'next';
import { brand } from '../lib/brand';
import './globals.css';
import {Footer} from '../components/Footer';
import {LocaleSkipLink} from '../components/LocaleSkipLink';
import {previewMetadata,siteOrigin,previewWebsiteJsonLdText} from '../lib/previewMetadata';
export const metadata: Metadata = {...previewMetadata('Explore South India',brand.tagline,'/'),metadataBase:new URL(siteOrigin),title:brand.name,icons:{icon:'/roam-india.svg',shortcut:'/roam-india.svg',apple:'/roam-india.svg'}};
// Browser extensions such as Grammarly inject attributes on body before hydration; suppress only that element warning.
export default function RootLayout({children}: Readonly<{children: React.ReactNode}>) { return <html lang="en"><body suppressHydrationWarning><script type="application/ld+json" dangerouslySetInnerHTML={{__html:previewWebsiteJsonLdText()}}/><LocaleSkipLink/><div className="ri-app-shell">{children}</div><Footer/></body></html>; }
