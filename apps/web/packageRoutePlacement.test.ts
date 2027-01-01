import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

test('regional map follows travel style, day itinerary and inclusions, never the hero',()=>{
 const source=readFileSync(new URL('./src/features/PackageDetails.tsx',import.meta.url),'utf8')
 const map=source.indexOf('<PackageRouteMap ')
 assert.ok(map>source.indexOf('id="travel-style"'))
 assert.ok(map>source.indexOf('<ItineraryJourney '))
 assert.ok(map>source.indexOf('<TierInclusions '))
 assert.ok(map<source.indexOf('<RelatedTours '))
 assert.equal(source.match(/<PackageRouteMap /g)?.length,1)
 assert.ok(!source.slice(source.indexOf('ri-package-hero-grid'),source.indexOf('<PackageQuickFacts')).includes('<PackageRouteMap'))
})
