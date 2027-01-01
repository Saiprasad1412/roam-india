'use client'
import {useLocale} from '@/lib/locale'
export function LocaleSkipLink(){const {locale,t}=useLocale();return <a lang={locale} className="ri-skip-link" href="#main-content">{t('Skip to main content','ప్రధాన విషయానికి వెళ్లండి')}</a>}