import test from 'node:test'
import assert from 'node:assert/strict'
import {preferredScrollBehavior} from './src/lib/motionPreference'
test('explicit scroll uses immediate movement for reduced motion; normal preference keeps smooth movement',()=>{
 assert.equal(preferredScrollBehavior(true),'auto')
 assert.equal(preferredScrollBehavior(false),'smooth')
 assert.equal(preferredScrollBehavior(),'smooth')
})
