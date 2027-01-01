'use client'
import {useLocale} from '@/lib/locale'
import {publicExtrasText} from '@/features/publicExtrasLocale'
export default function Loading(){
 const {locale}=useLocale(),tr=(text:string)=>publicExtrasText(locale,text);
return <main lang={locale} id="main-content" tabIndex={-1} className="ri-app-message"><p className="ri-eyebrow">Roam India</p><h1>{tr("Getting your journey ready.")}</h1><p role="status">{tr("Loading the page and its latest information.")}</p></main>}