import type {Locale} from '../lib/locale'
import {useLocale} from '../lib/locale'
export const packagePageMessages:Record<string,string>={
 "Print / Save as PDF": "ప్రింట్ / PDFగా సేవ్ చేయండి",
 "Back to package": "ప్యాకేజీకి తిరిగి వెళ్లండి",
 "Itinerary unavailable": "ప్రయాణ ప్రణాళిక అందుబాటులో లేదు",
 "Try refreshing or return to the package.": "రిఫ్రెష్ చేయండి లేదా ప్యాకేజీకి తిరిగి వెళ్లండి.",
 "Itinerary reference": "ప్రయాణ ప్రణాళిక సూచన",
 "Source details remain in English; translated interface only.": "మూల ప్రయాణ వివరాలు ఇంగ్లీష్‌లోనే ఉంటాయి; ఇంటర్‌ఫేస్ మాత్రమే అనువదించబడింది.",
 "Illustrative plan. No actual hotel, travel arrangement, reservation or charge.": "ఇది ఉదాహరణ ప్రణాళిక. నిజమైన హోటల్, ప్రయాణ ఏర్పాటు, రిజర్వేషన్ లేదా ఛార్జీ లేదు.",
 "Use Print / Save as PDF and choose your browser's Save as PDF destination. Photo sources are credited in the website's Photo Credits page.": "ప్రింట్ / PDFగా సేవ్ చేయండి ఎంపిక చేసి, బ్రౌజర్‌లో PDF సేవ్ చేసే గమ్యాన్ని ఎంచుకోండి. ఫోటోల మూలాలు వెబ్‌సైట్ ఫోటోల మూలాల పేజీలో ఉన్నాయి.",
 "Package details unavailable.": "ప్యాకేజీ వివరాలు అందుబాటులో లేవు.",
 "Retry": "మళ్లీ ప్రయత్నించండి",
 "All packages": "అన్ని ప్యాకేజీలు"
}
export function packagePageText(locale:Locale,text:string):string{return locale==='te'?packagePageMessages[text]??text:text}
export function usePackagePageText(){const {locale}=useLocale();return {locale,tr:(text:string)=>packagePageText(locale,text)}}
