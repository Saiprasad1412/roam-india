import {packageDateBounds} from './packageSearch'
export const holidaySource = 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2333136&lang=2&reg=48'
// Central government offices in Kerala, published 5 Nov 2026. Not an employer holiday guarantee.
const calendar = [
 {name:'Republic Day',te:'గణతంత్ర దినోత్సవం',holiday:'2027-01-26',start:'2027-01-23',end:'2027-01-26',leave:1},
 {name:'Good Friday',te:'గుడ్ ఫ్రైడే',holiday:'2027-03-26',start:'2027-03-26',end:'2027-03-28',leave:0},
 {name:'Mahavir Jayanti',te:'మహావీర జయంతి',holiday:'2027-04-19',start:'2027-04-17',end:'2027-04-19',leave:0},
 {name:'Buddha Purnima',te:'బుద్ధ పౌర్ణమి',holiday:'2027-05-20',start:'2027-05-20',end:'2027-05-23',leave:1},
] as const
export function upcomingHolidayWindows(now=Date.now()){
 const {min,max}=packageDateBounds(now)
 return calendar.filter(item=>item.start>=min&&item.end<=max).slice(0,3).map(item=>({...item,days:(Date.parse(item.end)-Date.parse(item.start))/86400000+1,href:'/packages?date='+item.start+'&days='+((Date.parse(item.end)-Date.parse(item.start))/86400000+1)}))
}
export function holidayDate(date:string,language:'en'|'te'){
 return new Intl.DateTimeFormat(language==='te'?'te-IN':'en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'}).format(new Date(date+'T00:00:00+05:30'))
}
