'use client'
import {useLocale} from '@/lib/locale'
import {publicExtrasText} from '@/features/publicExtrasLocale'
import {Header} from '@/components/Header'
export default function NotFound(){
 const {locale}=useLocale(),tr=(text:string)=>publicExtrasText(locale,text);
return <><Header/><main lang={locale} id="main-content" tabIndex={-1} className="ri-app-message"><p className="ri-eyebrow">{tr("404 · A different route")}</p><h1>{tr("This journey isn't here.")}</h1><p>{tr("The page may have moved or the itinerary is no longer listed. Let's get you back to the published catalogue.")}</p><a href="/packages" className="ri-btn ri-btn-primary">{tr("Browse packages")}</a><a href="/" className="ri-btn ri-btn-outline">{tr("Back to home")}</a><a href="/help" className="text-brand underline block mt-4">{tr("Help center")}</a></main></>}