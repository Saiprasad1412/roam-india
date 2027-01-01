import test from 'node:test'
import assert from 'node:assert/strict'
import {publicExtrasText} from './src/features/publicExtrasLocale'
test('Telugu public interface translations preserve English fallback',()=>{
 for(const key of ['Partner application · Demo','Sign in to create an application','Tour packages','Hotel','Transport','Guide','Restaurant','Submitted for simulated review','Edit draft','Destination photography','Photo source names, credits and license links remain in their original form.','Something went wrong','Getting your journey ready.','Browse packages','Same destination']){
  assert.equal(publicExtrasText('en',key),key)
  assert.match(publicExtrasText('te',key),/[\u0c00-\u0c7f]/,key)
 }
})
test('Source and machine identifiers remain unmodified',()=>{
 for(const identifier of ['draft','submitted','withdrawn','request_revisions','simulated_accepted','simulated_declined','Gokarna','Axis of eran','CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/','Max Vakhtbovych','Jayanth Muppaneni','Fictional source organization'])assert.equal(publicExtrasText('te',identifier),identifier)
})

import {pageStateMessages,pageStateText} from './src/features/pageStateLocale'
import {readFileSync} from 'node:fs'
test('Root loading and error states retain exact values without the full public extras dictionary',()=>{
 for(const key of Object.keys(pageStateMessages)){
  assert.equal(pageStateText('en',key),key)
  assert.equal(pageStateText('te',key),publicExtrasText('te',key),key)
  assert.match(pageStateText('te',key),/[\u0c00-\u0c7f]/)
 }
 assert.ok(Object.keys(pageStateMessages).length<=12)
 for(const name of ['error','loading','not-found']){
  const source=readFileSync(new URL('./src/app/'+name+'.tsx',import.meta.url),'utf8')
  assert.match(source,/from ['"]@\/features\/pageStateLocale['"]/)
  assert.doesNotMatch(source,/publicExtrasLocale|packageLocale/)
 }
})
