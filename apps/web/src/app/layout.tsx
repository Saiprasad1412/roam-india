import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'Travel Marketplace', description: 'Discover and compare thoughtfully planned trips.' };
export default function RootLayout({children}: Readonly<{children: React.ReactNode}>) { return <html lang="en"><body>{children}</body></html>; }
