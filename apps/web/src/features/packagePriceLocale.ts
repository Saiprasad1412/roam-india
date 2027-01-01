import type {Locale} from '../lib/locale'
import {useLocale} from '../lib/locale'
export const packagePriceMessages:Record<string,string>={
 "Pickup & return": "తీసుకోవడం, తిరిగి దింపడం",
 "Estimated package subtotal": "ప్యాకేజీ అంచనా ఉప మొత్తం",
 "Choose valid travellers": "సరైన ప్రయాణికుల సంఖ్య ఎంచుకోండి",
 "Price breakdown": "ధర వివరాలు",
 "Per traveller": "ఒక్కో ప్రయాణికుడికి",
 "Package subtotal": "ప్యాకేజీ ఉప మొత్తం",
 "Taxes": "పన్నులు",
 "Extra, not yet priced": "అదనపు ఖర్చు, ధర ఇంకా నిర్ధారించలేదు",
 "Common pickup included; travel to point extra": "సాధారణ సమావేశ స్థలం నుంచి రవాణా చేర్చబడింది; అక్కడికి రావడానికి అదనపు ఖర్చు",
 "Doorstep pickup quote required": "ఇంటి వద్ద రవాణా ధర అంచనా అవసరం",
 "See reviewed transfer terms; extra costs not quoted": "రవాణా నిబంధనలు చూడండి; అదనపు ఖర్చులు నిర్ధారించలేదు",
 "Optional expenses": "ఐచ్ఛిక ఖర్చులు",
 "Excluded unless listed": "పేర్కొంటే తప్ప చేర్చబడవు",
 "Discounts": "తగ్గింపులు",
 "None applied": "వర్తింపజేయలేదు",
 "Final payable": "చెల్లించాల్సిన తుది మొత్తం",
 "Not quoted": "ధర నిర్ధారించలేదు",
 "No real booking or charge. Taxes, additional transfer and optional costs are not included in the estimate.": "నిజమైన బుకింగ్ లేదా ఛార్జీ లేదు. పన్నులు, అదనపు రవాణా, ఐచ్ఛిక ఖర్చులు అంచనాలో లేవు.",
 "traveller": "ప్రయాణికుడు",
 "travellers": "ప్రయాణికులు"
}
export function packagePriceText(locale:Locale,text:string):string{return locale==='te'?packagePriceMessages[text]??text:text}
export function usePackagePriceText(){const {locale}=useLocale();return {locale,tr:(text:string)=>packagePriceText(locale,text)}}
