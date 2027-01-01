import {splitKnownSubtotal} from './src/features/tripCost'
import test from 'node:test'
import assert from 'node:assert/strict'
import {tripCost} from './src/features/tripCost'
test('complete trip calculator separates known estimated expenses from unknown',()=>{assert.deepEqual(tripCost(11998,['500','0','','1200','','','','']),{base:11998,extra:1700,total:13698,unknown:5});assert.equal(tripCost(11998,['-3','','','','','','','']),null);assert.equal(tripCost(11998,['1.5','','','','','','','']),null)})

test('whole rupee allocations reconcile equal and weighted shares with stable ties',()=>{
 assert.deepEqual(splitKnownSubtotal(100,3),[34,33,33])
 assert.deepEqual(splitKnownSubtotal(100,2,[1,2]),[33,67])
 assert.deepEqual(splitKnownSubtotal(5,3,[0,1,1]),[0,3,2])
 assert.deepEqual(splitKnownSubtotal(0,3),[0,0,0])
 assert.deepEqual(splitKnownSubtotal(12,12),Array(12).fill(1))
 for(const total of [1,11,99,999999999,Number.MAX_SAFE_INTEGER]){
  const result=splitKnownSubtotal(total,4,[2,4,0,3])!
  assert.equal(result.reduce((n,x)=>n+x,0),total)
  assert.equal(result[2],0)
 }
})
test('invalid amount, party and weights reject without allocation',()=>{
 for(const total of [-1,0.5,NaN,Infinity,Number.MAX_SAFE_INTEGER+1])assert.equal(splitKnownSubtotal(total,2),null)
 for(const party of [0,13,2.5,NaN])assert.equal(splitKnownSubtotal(10,party),null)
 for(const weights of [[0,0],[-1,1],[1.1,2],[101,1],[NaN,1],[1]])assert.equal(splitKnownSubtotal(10,2,weights),null)
 assert.equal(tripCost(Number.MAX_SAFE_INTEGER,['1','','','','','','','']),null)
 const partial=tripCost(100,['0','','','','','','',''])!
 assert.equal(partial.unknown,7);assert.deepEqual(splitKnownSubtotal(partial.total,3),[34,33,33])
})
