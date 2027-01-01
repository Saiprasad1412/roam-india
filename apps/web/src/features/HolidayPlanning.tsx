'use client'
import {useEffect,useState} from 'react'
import {useLocale} from '@/lib/locale'
import {holidaySource,holidayDate,upcomingHolidayWindows} from './holidayWindows'
export function HolidayPlanning(){
 const {locale,t}=useLocale()
 // Start with identical server/client markup; only present upcoming dates after the client clock is known.
 const [windows,setWindows]=useState<ReturnType<typeof upcomingHolidayWindows>>([])
 useEffect(()=>{const update=()=>{const next=upcomingHolidayWindows();setWindows(old=>old.map(w=>w.start).join()===next.map(w=>w.start).join()?old:next)};update();const timer=window.setInterval(update,60000);return()=>window.clearInterval(timer)},[])
 if(!windows.length)return null
 return <section lang={locale} className="ri-panel"><div className="ri-section-heading"><div><p className="ri-eyebrow">{t('Plan ahead','ముందుగానే ప్రణాళిక')}</p><h2>{t('Holiday travel windows','సెలవుల్లో ప్రయాణ అవకాశాలు')}</h2><p>{t('If you have Saturday and Sunday off, these holiday windows can give you a short break. Confirm your own leave first.','శని, ఆదివారాలు సెలవైతే, ఈ తేదీల్లో చిన్న ప్రయాణం ప్లాన్ చేసుకోవచ్చు. మీ సెలవులను ముందే నిర్ధారించుకోండి.')}</p></div></div><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{windows.map(w=><article key={w.holiday} className="rounded-xl border border-ink/15 p-4 bg-canvas"><p className="ri-eyebrow">{w.days} {t('days','రోజులు')} · {w.leave===0?t('No additional leave if applicable','వర్తిస్తే అదనపు సెలవు అవసరం లేదు'):t('1 weekday leave if applicable','వర్తిస్తే ఒక పని రోజు సెలవు అవసరం')}</p><h3 className="font-semibold text-lg mt-2">{locale==='te'?w.te:w.name}</h3><p className="text-sm mt-2 text-muted">{holidayDate(w.start,locale)} – {holidayDate(w.end,locale)}</p><p className="text-sm mt-1">{t('Holiday:','సెలవు:')} {holidayDate(w.holiday,locale)}</p><a className="ri-btn ri-btn-outline mt-4 w-full" href={"/packages?days="+w.days}>{t('Explore trips of this length','సరిపోలే డెమో తేదీలు చూడండి')}</a></article>)}</div><p className="text-sm text-muted mt-4">{t('Dates are from the 2027 Central Government offices in Kerala calendar, not a guarantee of leave, trip availability or price.','2027 కేరళ కేంద్ర ప్రభుత్వ కార్యాలయాల క్యాలెండర్ ఆధారంగా తేదీలు. సెలవు, ప్రయాణ లభ్యత లేదా ధరకు హామీ కాదు.')} <a className="underline text-brand" href={holidaySource} target="_blank" rel="noopener noreferrer">{t('Official calendar','అధికారిక క్యాలెండర్')}</a>.</p></section>
}

