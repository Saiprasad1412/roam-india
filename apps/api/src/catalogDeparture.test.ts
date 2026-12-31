import test from 'node:test'
import assert from 'node:assert/strict'
import {ordinaryDepartureDate,parseQuery,listing} from './modules/catalog.js'

const now=Date.parse('2027-01-01T19:00:00Z')
test('ordinary date and flexible window accept only a real India-future date and exact or ±3 days',()=>{
 assert.equal(ordinaryDepartureDate('2027-01-02',now),false)
 assert.equal(ordinaryDepartureDate('2027-01-03',now),true)
 for(const date of ['2027-02-29','2028-01-03','tomorrow','2027-1-03'])assert.equal(parseQuery({date},now),undefined)
 for(const flex of ['1','4','999','-3'])assert.equal(parseQuery({date:'2027-02-05',flex},now),undefined)
 assert.equal(parseQuery({flex:'3'},now),undefined)
 assert.equal(parseQuery({date:['2027-02-02','2027-02-05']},now),undefined)
 assert.equal(parseQuery({date:'2027-02-05',flex:'3'},now)?.flex,3)
 assert.equal(parseQuery({date:'2027-02-05'},now)?.flex,0)
})
test('cards read ordinary public departure inventory once, preserving date criteria for budget alternatives',()=>{
 const query=listing({view:'cards',budget:'1'})!
 assert.equal((query.text.match(/FROM public_departures/g)||[]).length,1)
 assert.match(query.text,/remaining>0/)
 assert.match(query.text,/date::date BETWEEN \$9::date-\$10::int AND \$9::date\+\$10::int/)
 assert.match(query.text,/DISTINCT ON \(slug\)/)
 assert.match(query.text,/LEFT JOIN open_departures d ON d\.slug=c\.slug/)
 assert.match(query.text,/CASE WHEN d.id IS NULL THEN NULL ELSE jsonb_build_object/)
 assert.match(query.text,/AND \(\$9::date IS NULL OR d\.id IS NOT NULL\)/)
 assert.match(query.text,/FROM matched/)
 assert.doesNotMatch(query.text,/public_group_departures|demo_holds|demo_departures/)
 assert.doesNotMatch(query.text.match(/SELECT ([^\n]+) FROM filtered ORDER BY/)![1],/\bitinerary\b|\btiers\b/)
 assert.deepEqual(query.values.slice(-2),[null,0])
 assert.equal((listing({view:'compare'})!.text.match(/FROM public_departures/g)||[]).length,0)
})
test('catalogue themes accept only named public itinerary vocabulary and parameterize matching terms',()=>{
 for(const theme of ['','coast','nature','heritage','food'])assert.ok(listing({theme}))
 for(const theme of ['family','__proto__','constructor','luxury;SELECT'])assert.equal(listing({theme}),undefined)
 assert.equal(listing({theme:['coast','heritage']}),undefined)
 const q=listing({theme:'food',view:'cards',budget:'5000'})!
 assert.match(q.text,/unnest\(\$11::text\[\]\)/)
 assert.match(q.text,/c\.itinerary::text/)
 assert.ok((q.values[10] as readonly string[]).includes('coffee estate'))
 const plain=listing({theme:'coast'})!
 assert.match(plain.text,/unnest\(\$9::text\[\]\)/)
 assert.ok((plain.values[8] as readonly string[]).includes('backwater'))
 assert.equal(listing({view:'cards'})!.values.length,10)
})
