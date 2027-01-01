import test from 'node:test'
import assert from 'node:assert/strict'
import {PACKAGE_SCROLL_KEY,captureResultsScroll,readResultsScroll,mergeResultsScroll,restoreResultsY,isResultHistoryReturn} from './src/features/packageScroll'
test('history state preserves existing Next router internals and stores only safe public scroll layout marker',()=>{
 const original={__NA:true,__PRIVATE_NEXTJS_INTERNALS_TREE:['tree'],unrelated:'keep'}
 const marker=captureResultsScroll(1500,900,'list')!
 assert.deepEqual(marker,{v:1,layout:'list',mode:'results',offset:600})
 const state=mergeResultsScroll(original,marker)
 assert.equal(state.__NA,true)
 assert.deepEqual(state.__PRIVATE_NEXTJS_INTERNALS_TREE,['tree'])
 assert.equal(state.unrelated,'keep')
 assert.deepEqual(readResultsScroll(state),marker)
 assert.ok(!(PACKAGE_SCROLL_KEY in original))
 assert.deepEqual(readResultsScroll(mergeResultsScroll(null,captureResultsScroll(100,null,'grid')!)),{v:1,layout:'grid',mode:'page',offset:100})
})
test('restoration clamps to current document and uses current result top; fresh navigation and reload never qualify',()=>{
 const marker=captureResultsScroll(1500,900,'list')!
 assert.equal(restoreResultsY(marker,1000,4000),1600)
 assert.equal(restoreResultsY(marker,1000,1200),1200)
 assert.equal(restoreResultsY(marker,null,1200),null)
 assert.equal(isResultHistoryReturn('navigate'),false)
 assert.equal(isResultHistoryReturn('reload'),false)
 assert.equal(isResultHistoryReturn('back_forward'),true)
 assert.equal(isResultHistoryReturn(undefined,true),true)
})
test('untrusted invalid state offsets, layout, malformed markers or absent history do not restore',()=>{
 const marker={v:1,layout:'grid',mode:'page',offset:20}
 for(const bad of [null,{}, {[PACKAGE_SCROLL_KEY]:{...marker,offset:-1}}, {[PACKAGE_SCROLL_KEY]:{...marker,offset:Infinity}}, {[PACKAGE_SCROLL_KEY]:{...marker,offset:'20'}}, {[PACKAGE_SCROLL_KEY]:{...marker,layout:'private'}}, {[PACKAGE_SCROLL_KEY]:{...marker,v:2}}])assert.equal(readResultsScroll(bad),null)
 assert.equal(captureResultsScroll(NaN,100,'grid'),null)
})
