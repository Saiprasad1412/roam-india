import test from 'node:test'
import assert from 'node:assert/strict'
import {legacyFinderHref,legacyServicesHref,legacyServiceDetailHref,legacyCostHref} from './src/features/planToolRoutes'
test('retired finder routes to Explore with valid destination, experience and group budget per person',()=>{
 const path=legacyFinderHref({region:'Kerala',destination:'munnar',experience:'nature',days:'5',budget:'24000',travelers:'3'})
 const result=new URL(path,'http://localhost')
 assert.equal(result.pathname,'/packages')
 assert.equal(result.searchParams.get('destination'),'munnar')
 assert.equal(result.searchParams.get('theme'),'nature')
 assert.equal(result.searchParams.get('budget'),'8000')
 assert.equal(result.searchParams.get('days'),'5')
})
test('retired finder discards invalid, duplicated or unsupported inputs',()=>{
 assert.equal(legacyFinderHref({destination:'../admin',budget:'-12',region:['Kerala','Telangana'],experience:'invalid',returnTo:'https://example.invalid'}),'/packages')
})
test('retired service catalogue opens the plain planner without advertising sample provider listings',()=>{
 assert.equal(legacyServicesHref({destination:'araku',q:'coffee',type:'restaurants',budget:'1000',page:'2'}),'/customize')
 assert.equal(legacyServicesHref({returnTo:'//evil.test',type:['hotels','guides']}),'/customize')
})
test('legacy service detail retains only a validated optional planner preference',()=>{
 assert.equal(legacyServiceDetailHref('araku-hotels'),'/customize?service=araku-hotels')
 for(const invalid of ['../account','a?x=1','https://evil.test','x'.repeat(81),'foo/bar',''])assert.equal(legacyServiceDetailHref(invalid),'/customize')
})
test('calculator compatibility isolates optional package quote parameters from draft source',()=>{
 const result=new URL(legacyCostHref({package:'coffee-walk',tier:'Comfort',travelers:'4'}),'http://localhost')
 assert.equal(result.pathname,'/customize');assert.equal(result.hash,'#trip-cost')
 assert.equal(result.searchParams.get('calcPackage'),'coffee-walk')
 assert.equal(result.searchParams.get('calcTier'),'Comfort')
 assert.equal(result.searchParams.get('calcTravelers'),'4')
 assert.equal(result.searchParams.has('package'),false)
 assert.equal(legacyCostHref({package:'../passwords',tier:'invalid',travelers:'999'}),'/customize?tool=cost#trip-cost')
})
