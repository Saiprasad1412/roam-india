import assert from 'node:assert/strict'
import test from 'node:test'
import {readCollection} from './src/lib/collectionLoad'

test('private list redirects expired authentication without an empty or stale collection',async()=>{
  assert.deepEqual(await readCollection(new Response('[]',{status:401})),{status:'redirecting'})
})

test('denied access and invalid or failed responses are not successful empty lists',async()=>{
  for (const response of [
    new Response('[]',{status:403}),
    new Response('[]',{status:500}),
    new Response(null,{status:204}),
    new Response('{"error":"unavailable"}',{status:200}),
    new Response('<html>error</html>',{status:200}),
  ]) assert.deepEqual(await readCollection(response),{status:'unavailable'})
})

test('successful collection responses expose only actual returned rows',async()=>{
  assert.deepEqual(await readCollection(new Response('[]')),{status:'ready',rows:[]})
  assert.deepEqual(await readCollection(new Response('[{"id":"synthetic"}]')),{status:'ready',rows:[{id:'synthetic'}]})
})
