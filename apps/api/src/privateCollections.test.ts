import test from 'node:test'
import assert from 'node:assert/strict'
import {collectionArgs} from './modules/privateCollections.js'
const id='12345678-1234-1234-1234-123456789abc'
test('private collection actions allow only exact owner-scoped request fields',()=>{
 assert.equal(collectionArgs(true,{},null)?.op,'list')
 assert.equal(collectionArgs(true,{id},null)?.op,'detail')
 assert.equal(collectionArgs(true,{id:[id]},null),undefined)
 assert.equal(collectionArgs(false,{}, {action:'create',title:'South India',owner:id}),undefined)
 assert.equal(collectionArgs(false,{}, {action:'create',title:'hello@example.invalid'}),undefined)
 assert.equal(collectionArgs(false,{}, {action:'create',title:'https://private.example'}),undefined)
 assert.equal(collectionArgs(false,{}, {action:'rename',id,title:'x'.repeat(61)}),undefined)
 assert.equal(collectionArgs(false,{}, {action:'add',id,kind:'draft',value:'some-private-draft'}),undefined)
 assert.equal(collectionArgs(false,{}, {action:'add',id,kind:'package',value:'lake-cruise'})?.op,'add')
 assert.equal(collectionArgs(false,{}, {action:'remove',id,target:id})?.target,id)
 assert.equal(collectionArgs(false,{}, {action:'archive',id,target:id}),undefined)
})