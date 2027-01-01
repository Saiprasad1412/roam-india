'use client'
import {useLocale} from '@/lib/locale'
import {publicTravelLabel} from './travelPublicLocale'
export function PublicTravelText({text}:{text:string}){const {locale}=useLocale();return <span lang={locale}>{publicTravelLabel(locale,text)}</span>}
export function PublicTravelNotice(){const {locale}=useLocale();return locale==='te'?<p lang="te" className="text-sm text-muted my-2">{publicTravelLabel(locale,'English catalogue details and names remain unchanged.')}</p>:null}
import type {ReactNode} from 'react'
import {CompactState} from '@/components/CompactState'
export function PublicTravelState({kind,title,description,children,level=2}:{kind:'loading'|'error'|'empty';title:string;description:string;children?:ReactNode;level?:1|2|3}){
 const {locale}=useLocale()
 return <div lang={locale}><CompactState kind={kind} level={level} title={publicTravelLabel(locale,title)} description={publicTravelLabel(locale,description)}>{children}</CompactState></div>
}
export function PublicTravelOption({value,text}:{value:string;text:string}){const {locale}=useLocale();return <option value={value} lang={locale}>{publicTravelLabel(locale,text)}</option>}
