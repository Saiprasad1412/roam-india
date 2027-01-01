'use client'
import {usePackageText} from './packageLocale'
export function PackageLabel({text}:{text:string}){const {locale,tr}=usePackageText();return <span lang={locale}>{tr(text)}</span>}
export function PackageLanguageNotice(){const {locale,tr}=usePackageText();return locale==='te'?<p lang="te" className="text-sm text-muted">{tr('Source details remain in English; translated interface only.')}</p>:null}
