import type { Tour } from '../../../../contracts/catalog'
type RelatedInput=Pick<Tour,'slug'|'region'|'destination'|'days'|'pickup'|'end_city'|'route_stops'|'place'>
const norm=(value:string)=>value.trim().toLocaleLowerCase('en-IN')
function stops(t:RelatedInput){
 const endpoint=new Set([t.pickup,t.end_city||t.pickup].map(norm))
 const actual=new Set((t.route_stops||[]).map(norm).filter(x=>!endpoint.has(x)))
 return actual.size?actual:new Set([norm(t.place)])
}
export function relatedMatch(a:RelatedInput,b:RelatedInput){
 if(a.slug===b.slug||a.region!==b.region||Math.abs(a.days-b.days)>2)return null
 if(a.destination===b.destination)return {reason:'Same destination',score:100-Math.abs(a.days-b.days)}
 const left=stops(a),right=stops(b)
 const overlap=[...left].filter(x=>right.has(x))
 if(!overlap.length||overlap.length/left.size<.5||overlap.length/right.size<.5)return null
 return {reason:'Overlapping sightseeing route',score:50+overlap.length-Math.abs(a.days-b.days)}
}
export function findRelated<T extends RelatedInput>(tour:RelatedInput,catalog:T[]){
 return catalog.map(candidate=>({candidate,match:relatedMatch(tour,candidate)})).filter(x=>x.match!==null).sort((a,b)=>b.match!.score-a.match!.score||a.candidate.slug.localeCompare(b.candidate.slug)).slice(0,3)
}