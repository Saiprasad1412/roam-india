'use client'
import {useLocale} from '@/lib/locale'
import {publicExtrasText} from '@/features/publicExtrasLocale'
import {Header} from '@/components/Header'
export default function ErrorPage({reset}:{error:Error & {digest?:string};reset:()=>void}){
 const {locale}=useLocale(),tr=(text:string)=>publicExtrasText(locale,text);
return <><Header/><main lang={locale} id="main-content" tabIndex={-1} className="ri-app-message"><p className="ri-eyebrow">{tr("Something went wrong")}</p><h1>{tr("We couldn't load this journey.")}</h1><p>{tr("Try again. Your account records have not been changed by this page error.")}</p><button className="ri-btn ri-btn-primary" onClick={reset}>{tr("Retry page")}</button><a className="ri-btn ri-btn-outline" href="/">{tr("Back to home")}</a><a className="text-brand underline block mt-4" href="/help">{tr("Help center")}</a></main></>}