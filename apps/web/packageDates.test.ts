import test from 'node:test'
import assert from 'node:assert/strict'
import {parsePackageSearch,packageSearchPath,packageSearchQuery,packageDateBounds,validPackageDate} from './src/features/packageSearch'

const now=Date.parse('2027-01-01T19:00:00Z') // already 2 Jan in India
test('ordinary departure date query bounds use India calendar, reject impossible dates and duplicates',()=>{
 assert.equal(packageDateBounds(now).min,'2027-01-03')
 assert.equal(validPackageDate('2027-01-02',now),false)
 assert.equal(validPackageDate('2027-01-03',now),true)
 assert.equal(validPackageDate('2027-02-29',now),false)
 assert.equal(validPackageDate('2028-01-03',now),false)
 const invalid=parsePackageSearch(new URLSearchParams('date=2027-01-08&date=2027-01-09&flex=3'),now)
 assert.equal(invalid.criteria.date,'')
 assert.equal(invalid.criteria.flex,'')
})
test('exact and bounded flexible dates remain in a shareable URL; clearing date clears its window',()=>{
 const chosen=parsePackageSearch(new URLSearchParams('q=Araku&date=2027-02-05&flex=3&page=2'),now)
 assert.equal(chosen.criteria.date,'2027-02-05')
 assert.equal(chosen.criteria.flex,'3')
 assert.deepEqual(parsePackageSearch(new URL(packageSearchPath(chosen),'http://localhost').searchParams,now),chosen)
 assert.equal(packageSearchQuery(chosen).get('date'),'2027-02-05')
 assert.equal(parsePackageSearch({date:'2027-02-05',flex:'30'},now).criteria.flex,'')
 assert.equal(parsePackageSearch({flex:'3'},now).criteria.flex,'')
})