import test from 'node:test'
import assert from 'node:assert/strict'
import {deadlineRead} from './src/lib/deadlineRead'
const slow=async(_path:RequestInfo|URL,init?:RequestInit)=>new Promise<Response>((_resolve,reject)=>init?.signal?.addEventListener('abort',()=>reject(init.signal?.reason),{once:true}))
test('deadline GET returns actual response and preserves parent cancel without retry',async()=>{
 let calls=0
 const result=await deadlineRead('/api/example',{cache:'no-store'},async r=>r.json(),100,async(_path,init)=>{calls++;assert.equal(init?.method,'GET');assert.equal(init?.cache,'no-store');return Response.json({ok:true})})
 assert.deepEqual(result,{ok:true});assert.equal(calls,1)
 const c=new AbortController()
 const promise=deadlineRead('/api/example',{signal:c.signal},async r=>r.json(),200,slow)
 c.abort(new DOMException('Navigation','AbortError'))
 await assert.rejects(promise,{name:'AbortError'})
 assert.equal(c.signal.aborted,true)
})
test('timeout terminates a stalled GET without cancelling caller or retrying a mutation',async()=>{
 const c=new AbortController()
 await assert.rejects(deadlineRead('/api/example',{signal:c.signal},async r=>r.json(),10,slow),{name:'TimeoutError'})
 assert.equal(c.signal.aborted,false)
 await assert.rejects(deadlineRead('/api/example',{method:'POST'},async r=>r.json(),10,slow),/Only GET/)
})
test('deadline stays active until body consumption finishes',async()=>{
 await assert.rejects(deadlineRead('/api/example',{},async()=>{await new Promise(r=>setTimeout(r,25));return true},5,async()=>Response.json({ok:true})),{name:'TimeoutError'})
})