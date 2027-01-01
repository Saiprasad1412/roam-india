import test from 'node:test'
import assert from 'node:assert/strict'
import {parsePackageSearch,packageSearchPath,packageSearchQuery,packageDefaults,validBudget,normalizeSearch,budgetSliderValue,sliderBudget,MAX_QUICK_BUDGET} from './src/features/packageSearch'
test('shareable URL keeps real pickup and all filters, including pagination',()=>{
 const url=new URL('http://localhost/packages?q=Borra+Caves&pickup=Visakhapatnam&region=Andhra+Pradesh&destination=araku&days=3&budget=5000&sort=low&page=2')
 const state=parsePackageSearch(url.searchParams)
 assert.deepEqual(state,{criteria:{q:'Borra Caves',destination:'araku',region:'Andhra Pradesh',days:'3',budget:'5000',sort:'low',pickup:'Visakhapatnam',date:'',flex:'',theme:'',activity:''},page:2})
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
test('travel style filters accept only the fixed published-text theme labels and preserve their shareable URL',()=>{
 for(const theme of ['coast','nature','heritage','food']){
  const state=parsePackageSearch(new URLSearchParams('theme='+theme+'&q=Munnar'))
  assert.equal(state.criteria.theme,theme)
  assert.equal(packageSearchQuery(state).get('theme'),theme)
 }
 for(const query of ['theme=family','theme=Nature','theme=__proto__','theme=coast&theme=nature','theme=%00'])assert.equal(parsePackageSearch(new URLSearchParams(query)).criteria.theme,'')
})

test('quick budget slider uses bounded steps without narrowing exact input validation',()=>{
 assert.equal(budgetSliderValue(''),MAX_QUICK_BUDGET)
 assert.equal(budgetSliderValue('6100'),6000)
 assert.equal(budgetSliderValue('167000'),MAX_QUICK_BUDGET)
 assert.equal(budgetSliderValue('1'),500)
 assert.equal(sliderBudget(6500),'6500')
 assert.equal(sliderBudget(MAX_QUICK_BUDGET),'')
 assert.equal(sliderBudget(6501),undefined)
 assert.equal(sliderBudget(999999999),undefined)
 assert(validBudget('167000'))
})
test('long-weekend is a 3-4 day length choice while exact days and reviewed activities remain shareable',()=>{
 const state=parsePackageSearch(new URLSearchParams('days=long-weekend&activity=hike&theme=nature'))
 assert.equal(state.criteria.days,'long-weekend')
 assert.equal(state.criteria.activity,'hike')
 assert.equal(packageSearchQuery(state).get('activity'),'hike')
 assert.deepEqual(parsePackageSearch(new URLSearchParams(packageSearchQuery(state))),state)
 assert.equal(parsePackageSearch({days:'3',activity:'canoe'}).criteria.days,'3')
 for(const value of ['wildlife','family','__proto__','hike&activity=canoe'])assert.equal(parsePackageSearch(new URLSearchParams('activity='+value)).criteria.activity,'')
 assert.equal(parsePackageSearch({days:'weekend-special'}).criteria.days,'')
})
