import type { Tour,SightCard } from '../../../../contracts/catalog'
const logistics=/^(?:travel\s*&\s*transfers|road (?:journey|return|transfer)|drive\b|pickup\b|early .*pickup|morning transfer|evening return|return to|breakfast\b|hotel check|lodge check|check.?in|disembark|meet\b|drop\b|board the houseboat)/i
export function highlightLabel(sight:SightCard){
 const title=sight.title.trim()
 if(!logistics.test(title))return title.replace(/;.*$/,'').replace(/\s+and check[ -]?in$/i,'')
 const segment=sight.description.split(';').map(s=>s.trim()).find(s=>s&& !logistics.test(s)&&/beach|temple|palace|statue|viewpoint|gardens|lake|market|museum|walk|heritage|hike|memorial/i.test(s))
 return segment?.replace(/^visit\s+(?:the\s+)?/i,'')||null
}
export function routeHighlights(tour:Pick<Tour,'itinerary'>){
 const list=(tour.itinerary||[]).flatMap(day=>day.sights?.length?day.sights:day.activities.map(title=>({title,description:title}))).map(s=>{const label=highlightLabel(s);if(!label||/^optional\b/i.test(label)||/\bhotel check[ -]?in\b/i.test(label))return null;return s.description.startsWith(label+',')&&/temple|palace|beach|museum|viewpoint/i.test(s.description)?s.description.split(';')[0]:label}).filter((x):x is string=>Boolean(x))
 return [...new Set(list)].slice(0,6)
}
export function experienceSummary(tour:Tour,tier:'Essential'|'Comfort'|'Luxury'){
 const points=routeHighlights(tour)
 if(tier!=='Essential')return tour.tiers?.[tier]?.activities||points.join(' · ')||tour.guide
 return points.length?points.join(' · '):tour.guide
}