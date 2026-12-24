import test from 'node:test'
import assert from 'node:assert/strict'
import { splitSavings, inr } from './src/features/savings'

test('monthly goals preserve integer paise and distribute the remainder first',()=>{
  assert.deepEqual(splitSavings('100.01','3'),[3334,3334,3333])
  assert.deepEqual(splitSavings('0.01','2'),[1,0])
  assert.deepEqual(splitSavings('1.2','1'),[120])
  for (let n=1;n<=36;n++) {
    const amounts=splitSavings('999999999.99',String(n))!
    assert.equal(amounts.length,n)
    assert.equal(amounts.reduce((sum,x)=>sum+x,0),99999999999)
    assert.ok(amounts.every(Number.isSafeInteger))
  }
  assert.equal(inr(9007199254740991),'₹9,00,71,99,25,47,409.91')
})

test('savings rejects invalid precision, bounds and non-decimal forms',()=>{
  for (const total of ['','0','-1','1e2','1.234','1000000000','NaN']) assert.equal(splitSavings(total,'1'),undefined)
  for (const n of ['0','37','1.5','-2','']) assert.equal(splitSavings('1',n),undefined)
})
