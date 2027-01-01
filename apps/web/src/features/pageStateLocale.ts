import type {Locale} from '../lib/locale'
export const pageStateMessages:Record<string,string>={
 "Something went wrong": "ఏదో సమస్య ఏర్పడింది",
 "We couldn't load this journey.": "ఈ ప్రయాణాన్ని లోడ్ చేయలేకపోయాం.",
 "Try again. Your account records have not been changed by this page error.": "మళ్లీ ప్రయత్నించండి. ఈ పేజీ లోపం వల్ల మీ ఖాతా రికార్డులు మారలేదు.",
 "Retry page": "పేజీని మళ్లీ ప్రయత్నించండి",
 "Back to home": "హోమ్‌కు తిరిగి వెళ్లండి",
 "Help center": "సహాయ కేంద్రం",
 "Getting your journey ready.": "మీ ప్రయాణ పేజీ సిద్ధమవుతోంది.",
 "Loading the page and its latest information.": "పేజీ, తాజా వివరాలు లోడ్ అవుతున్నాయి.",
 "404 · A different route": "404 · ఈ పేజీ మార్గం వేరు",
 "This journey isn't here.": "ఈ ప్రయాణం ఇక్కడ లేదు.",
 "The page may have moved or the itinerary is no longer listed. Let's get you back to the published catalogue.": "ఈ పేజీ మారి ఉండవచ్చు లేదా ప్రయాణ ప్రణాళిక ఇక జాబితాలో లేకపోవచ్చు. ప్రచురించిన ప్యాకేజీల జాబితాకు తిరిగి వెళ్దాం.",
 "Browse packages": "ప్యాకేజీలు చూడండి"
}
export function pageStateText(locale:Locale,text:string):string{return locale==='te'?pageStateMessages[text]??text:text}
