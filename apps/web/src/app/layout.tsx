import type { Metadata } from 'next';
import { brand } from '../lib/brand';
import './globals.css';
import {Footer} from '../components/Footer';
import {previewMetadata,siteOrigin} from '../lib/previewMetadata';
export const metadata: Metadata = {...previewMetadata('Explore South India',brand.tagline,'/'),metadataBase:new URL(siteOrigin),title:{default:brand.name,template:'%s | Roam India'}};
// Browser extensions such as Grammarly inject attributes on body before hydration; suppress only that element warning.
export default function RootLayout({children}: Readonly<{children: React.ReactNode}>) { return <html lang="en"><body suppressHydrationWarning><a className="ri-skip-link" href="#main-content">Skip to main content</a><div className="ri-app-shell">{children}</div><Footer/></body></html>; }
