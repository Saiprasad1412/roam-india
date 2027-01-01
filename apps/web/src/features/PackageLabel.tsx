'use client'
import {usePackagePageText} from './packagePageLocale'
export function PackageLabel({text}:{text:string}){const {locale,tr}=usePackagePageText();return <span lang={locale}>{tr(text)}</span>}
export function PackageLanguageNotice(){const {locale,tr}=usePackagePageText();return locale==='te'?<p lang="te" className="text-sm text-muted">{tr('Source details remain in English; translated interface only.')}</p>:null}
