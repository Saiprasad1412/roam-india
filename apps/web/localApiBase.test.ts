import test from 'node:test'
import assert from 'node:assert/strict'
import {localApiBase} from './src/lib/localApiBase'
test('API rewrites and server renders share the exact isolated loopback target; hosted is fixed',()=>{
 assert.equal(localApiBase({}),'http://127.0.0.1:4000')
 assert.equal(localApiBase({TRAVEL_LOCAL_API_PORT:'4003'}),'http://127.0.0.1:4003')
 assert.equal(localApiBase({ROAM_HOSTED_DEMO:'1',TRAVEL_LOCAL_API_PORT:'4003'}),'http://127.0.0.1:4000')
 assert.equal(localApiBase({TRAVEL_LOCAL_API_PORT:'4002'}),'http://127.0.0.1:4002')
 assert.equal(localApiBase({TRAVEL_LOCAL_API_4001:'1'}),'http://127.0.0.1:4001')
 assert.equal(localApiBase({TRAVEL_LOCAL_API_PORT:'4001'}),'http://127.0.0.1:4001')
 assert.equal(localApiBase({ROAM_HOSTED_DEMO:'1',TRAVEL_LOCAL_API_PORT:'4001'}),'http://127.0.0.1:4000')
 assert.equal(localApiBase({TRAVEL_LOCAL_API_PORT:'http://example.invalid',TRAVEL_LOCAL_API_4001:'no'}),'http://127.0.0.1:4000')
 assert.equal(localApiBase({ROAM_HOSTED_DEMO:'1',TRAVEL_LOCAL_API_PORT:'4002'}),'http://127.0.0.1:4000')
})