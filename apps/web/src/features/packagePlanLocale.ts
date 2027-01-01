import type {Locale} from '../lib/locale'
import {useLocale} from '../lib/locale'
export const packagePlanMessages:Record<string,string>={
 "/ person": "/ వ్యక్తి",
 "Day": "రోజు",
 "Photo reference unavailable": "ఫోటో అందుబాటులో లేదు",
 "Journey step": "ప్రయాణ దశ",
 "Experience": "అనుభవం",
 "curated fixed itinerary": "ఎంచుకున్న నిర్దిష్ట ప్రయాణ ప్రణాళిక",
 "Common meetup pickup and return, shared group schedule.": "సాధారణ సమావేశ స్థలంలో తీసుకోవడం, తిరిగి దింపడం; సమూహ షెడ్యూల్.",
 "Door-to-door pickup and return, separate transfer quotation pending confirmed origin.": "ఇంటి వద్ద తీసుకోవడం, తిరిగి దింపడం; ప్రారంభ స్థలం నిర్ధారణ తర్వాత రవాణా ధర అంచనా వేరు.",
 "Daily sightseeing & overnight plan": "రోజువారీ సందర్శనలు, రాత్రి వసతి ప్రణాళిక",
 "Expand all days": "అన్ని రోజులు విప్పండి",
 "Collapse all days": "అన్ని రోజులు మడవండి",
 "Travel & transfers:": "ప్రయాణం, రవాణా:",
 "Overnight:": "రాత్రి వసతి:",
 "Representative accommodation class only; property not contracted.": "వసతి తరగతి ఉదాహరణ మాత్రమే; హోటల్ ఒప్పందం లేదు.",
 "No overnight stay on this day.": "ఈ రోజు రాత్రి వసతి లేదు.",
 "Meals:": "భోజనం:",
 "Visit timing (illustrative):": "సందర్శన సమయం (ఉదాహరణ):",
 "Transport, dining and experiences": "రవాణా, భోజనం, అనుభవాలు",
 "Vehicle": "వాహనం",
 "Meal plan / restaurant class": "భోజన ప్రణాళిక / రెస్టారెంట్ తరగతి",
 "Included activity policy": "చేర్చిన కార్యకలాపాల విధానం",
 "Not included": "చేర్చబడనివి",
 "Price basis & transfer": "ధరకు ఆధారం, రవాణా",
 "Fixed common meetup transfer only; independent travel to the pickup point excluded.": "నిర్దిష్ట సమావేశ స్థలం నుంచి రవాణా మాత్రమే; ఆ స్థలానికి సొంతంగా రావడానికి ఖర్చు చేర్చలేదు.",
 "Private tier; additional home-transfer logistics and cost require an origin-based quote. No instant booking while pending.": "ప్రైవేట్ స్థాయి; ఇంటి వద్ద రవాణాకు అదనపు ఏర్పాట్లు, ధర కోసం ప్రారంభ స్థలం ఆధారంగా అంచనా అవసరం. అది పెండింగ్‌లో ఉన్నప్పుడు తక్షణ బుకింగ్ లేదు.",
 "Illustrative demo itinerary. Exact hotel, restaurant, vehicle, admissions and availability are not contracted.": "ఉదాహరణ డెమో ప్రయాణ ప్రణాళిక. నిర్దిష్ట హోటల్, రెస్టారెంట్, వాహనం, ప్రవేశాలు, అందుబాటు ఒప్పందం చేయలేదు.",
 "Photography credits": "ఫోటోల మూలాలు",
 "Destination reference photograph": "గమ్యస్థాన సూచన ఫోటో",
 "Representative room class, not a confirmed property or room assignment": "వసతి గది తరగతి ఉదాహరణ మాత్రమే; నిర్ధారించిన హోటల్ లేదా గది కేటాయింపు కాదు",
 "Representative houseboat common area, not a cabin bedroom or booked vessel": "హౌస్‌బోట్ సాధారణ ప్రాంతానికి ఉదాహరణ మాత్రమే; క్యాబిన్ పడకగది లేదా బుక్ చేసిన బోట్ కాదు",
 "Representative houseboat exterior, not a booked vessel": "హౌస్‌బోట్ బయట రూపానికి ఉదాహరణ మాత్రమే; బుక్ చేసిన బోట్ కాదు",
 "Araku valley area landscape, not the exact viewpoint": "అరకు లోయ ప్రాంత దృశ్యం; ఖచ్చితమైన వ్యూపాయింట్ కాదు"
}
export function packagePlanText(locale:Locale,text:string):string{return locale==='te'?packagePlanMessages[text]??text:text}
export function usePackagePlanText(){const {locale}=useLocale();return {locale,tr:(text:string)=>packagePlanText(locale,text)}}
