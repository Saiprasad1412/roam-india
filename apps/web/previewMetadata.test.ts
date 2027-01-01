import test from 'node:test'
import assert from 'node:assert/strict'
import {previewMetadata,previewWebsiteJsonLdText,siteOrigin} from './src/lib/previewMetadata'
test('demo metadata stays unindexed and structured data makes no commerce claims',()=>{
 const data=JSON.parse(previewWebsiteJsonLdText());assert.equal(data['@type'],'WebSite');assert.equal(data.url,siteOrigin);assert.match(data.description,/demonstration/);assert.equal(data.offers,undefined);assert.equal(data.aggregateRating,undefined)
 assert.deepEqual(previewMetadata('Explore','Sample','/packages').robots,{index:false,follow:false});assert.equal(previewMetadata('Explore','Sample','/packages').alternates?.canonical,siteOrigin+'/packages')
})

test('browser title is exactly the brand across route metadata, while social descriptions remain contextual',()=>{
 for(const name of ['Explore','Solo Trips','Plan a Trip','Kerala circuit','Account']){
  const info=previewMetadata(name,'Sample','/packages')
  assert.equal(info.title,'Roam India')
  assert.equal(info.openGraph?.title,name+' | Roam India')
 }
})