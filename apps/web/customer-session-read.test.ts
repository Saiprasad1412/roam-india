import test from 'node:test'
import assert from 'node:assert/strict'
import {makeCustomerSessionReader} from './src/lib/customerSessionRead'
test('simultaneous session reads share one request; settled or failed response is never cached',async()=>{
 let calls=0
 let finish:(value:Response)=>void=()=>{}
 const request=(async(_input:RequestInfo|URL,init?:RequestInit)=>{calls++;assert.equal(init?.cache,'no-store');return new Promise<Response>(resolve=>{finish=resolve})}) as typeof fetch
 const read=makeCustomerSessionReader(request)
 const first=read(),second=read()
 assert.equal(calls,1)
 finish(new Response(JSON.stringify({name:'Synthetic'}),{status:200}))
 const a=await first,b=await second
 assert.deepEqual(await a.json(),{name:'Synthetic'});assert.deepEqual(await b.json(),{name:'Synthetic'})
 const third=read();assert.equal(calls,2);finish(new Response(null,{status:401}));assert.equal((await third).status,401)
 const fourth=read();assert.equal(calls,3);finish(new Response(null,{status:204}));assert.equal((await fourth).status,204)
})