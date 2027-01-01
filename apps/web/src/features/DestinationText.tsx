'use client'
import {useLocale} from '@/lib/locale'
export function DestinationText({en,te}:{en:string;te:string}){const {locale,t}=useLocale();return <span lang={locale}>{t(en,te)}</span>}
