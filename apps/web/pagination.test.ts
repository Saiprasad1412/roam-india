import test from 'node:test'
import assert from 'node:assert/strict'
import {paginationItems,paginationSummary} from './src/features/pagination'
test('numbered catalogue pagination shows first, current, last and bounded gaps',()=>{
 assert.deepEqual(paginationItems(1,2),[1,2])
 assert.deepEqual(paginationItems(1,30),[1,2,3,4,'ellipsis',30])
 assert.deepEqual(paginationItems(15,30),[1,'ellipsis',14,15,16,'ellipsis',30])
 assert.deepEqual(paginationItems(30,30),[1,'ellipsis',27,28,29,30])
 for(let pages=1;pages<100;pages++)for(let page=1;page<=pages;page++){
  const entries=paginationItems(page,pages)
  assert(entries.includes(1)&&entries.includes(page)&&entries.includes(pages))
  assert(entries.length<=7)
  const nums=entries.filter((v):v is number=>typeof v==='number')
  assert.deepEqual(nums,[...new Set(nums)].sort((a,b)=>a-b))
 }
})
test('result range precisely reflects page, total, limit and empty/invalid state',()=>{
 assert.deepEqual(paginationSummary(1,13,12),{pages:2,first:1,last:12})
 assert.deepEqual(paginationSummary(2,13,12),{pages:2,first:13,last:13})
 assert.deepEqual(paginationSummary(3,13,12),{pages:2,first:0,last:0})
 assert.deepEqual(paginationSummary(1,0,12),{pages:1,first:0,last:0})
 assert.equal(paginationSummary(1,13,0),null)
})