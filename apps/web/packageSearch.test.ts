import test from 'node:test'
import assert from 'node:assert/strict'
import {parsePackageSearch,packageSearchPath,packageSearchQuery,packageDefaults,validBudget,normalizeSearch} from './src/features/packageSearch'
test('shareable URL keeps real pickup and all filters, including pagination',()=>{
 const url=new URL('http://localhost/packages?q=Borra+Caves&pickup=Visakhapatnam&region=Andhra+Pradesh&destination=araku&days=3&budget=5000&sort=low&page=2')
 const state=parsePackageSearch(url.searchParams)
 assert.deepEqual(state,{criteria:{q:'Borra Caves',destination:'araku',region:'Andhra Pradesh',days:'3',budget:'5000',sort:'low',pickup:'Visakhapatnam',date:'',flex:''},page:2})
 assert.deepEqual(parsePackageSearch(new URL(packageSearchPath(state),'http://localhost').searchParams),state)
 assert.equal(packageSearchQuery(state).get('page'),'2')
})
test('malformed or duplicate URL fields cannot become unsafe or invalid queries',()=>{
 const state=parsePackageSearch(new URLSearchParams('q=a&q=b&pickup=%00&budget=1e3&destination=../admin&sort=bad&days=999&page=-2&region=unknown'))
 assert.deepEqual(state,{criteria:packageDefaults,page:1})
 const obj=parsePackageSearch({q:'  coast  ',pickup:['Hyderabad','Kochi'],budget:'1',page:'10000'})
 assert.equal(obj.criteria.q,'coast');assert.equal(obj.criteria.pickup,'');assert.equal(obj.criteria.budget,'1');assert.equal(obj.page,10000)
 assert.equal(validBudget('999999999'),true);assert.equal(validBudget('1000000000'),false)
 assert.equal(packageSearchPath(normalizeSearch({criteria:{...packageDefaults,budget:'1e3'},page:0})),'/packages')
 assert.equal(packageSearchPath({criteria:packageDefaults,page:1}),'/packages')
})