import test from 'node:test'
import assert from 'node:assert/strict'
import {discoveryText} from './src/features/discoveryLocale'
import {packageSearchQuery,parsePackageSearch} from './src/features/packageSearch'
test('Telugu labels are native text, English fallback only for untranslated dynamic catalogue content',()=>{
 for(const key of ['Explore South India tours','Find packages','Trip finder','Departure city','Travel style','Itinerary activity','No exact package match','Check your search or filters.','Coast & water','Guided hikes','Lowest price','3 days','Continue']){
  assert.equal(discoveryText('en',key),key)
  assert.match(discoveryText('te',key),/[\u0c00-\u0c7f]/,key)
 }
 assert.equal(discoveryText('te','Araku scenic package private dynamic title'),'Araku scenic package private dynamic title')
})
test('localization renders labels without altering canonical search and public enum values',()=>{
 const state=parsePackageSearch(new URLSearchParams('region=Kerala&theme=coast&activity=canoe&days=long-weekend'))
 assert.equal(discoveryText('te','Kerala'),'కేరళ')
 assert.equal(packageSearchQuery(state).get('region'),'Kerala')
 assert.equal(packageSearchQuery(state).get('theme'),'coast')
 assert.equal(packageSearchQuery(state).get('activity'),'canoe')
 assert.equal(packageSearchQuery(state).get('days'),'long-weekend')
})
