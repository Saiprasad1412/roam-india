import { paymentHistory } from './modules/paymentHistory.js'
import { testReview } from './modules/testReview.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHmac,randomUUID } from 'node:crypto'
import type { PoolClient } from 'pg'
import { gateway } from './modules/razorpay.js'
import { prepare,start } from './modules/payments.js'

const secret=randomUUID(),hook=randomUUID()
const config={RAZORPAY_MODE:'test',RAZORPAY_KEY_ID:'rzp_test_syntheticOnly',
  RAZORPAY_KEY_SECRET:secret,RAZORPAY_WEBHOOK_SECRET:hook}
const sign=(key:string,data:string|Buffer)=>createHmac('sha256',key).update(data).digest('hex')
const booking=randomUUID()
const intent={id:randomUUID(),amount:1960000,state:'creating',fresh:true,order_id:null}

test('disabled or live configuration fails closed',()=>{
  for(const env of [{},{...config,RAZORPAY_MODE:'live'},{...config,RAZORPAY_KEY_ID:'rzp_live_invalid'},
    {...config,RAZORPAY_WEBHOOK_SECRET:secret}]) assert.equal(gateway(env),undefined)
})

test('callback uses stored order and capture must match every field',async()=>{
  const payment={id:'pay_A',order_id:'order_A',amount:intent.amount,currency:'INR',captured:true,status:'captured'}
  let patch:object={}
  const api=gateway(config,async url=>{
    assert.equal(url,'https://api.razorpay.com/v1/payments/pay_A')
    return Response.json({...payment,...patch})
  })!
  const sig=sign(secret,'order_A|pay_A')
  assert.ok(api.signed('order_A','pay_A',sig))
  assert.ok(!api.signed('order_B','pay_A',sig))
  assert.ok(!api.signed('order_A','pay_A','invalid'))
  assert.equal(await api.captured('order_A','pay_A',intent.amount),intent.amount)
  for(patch of [{status:'authorized'},{captured:false},{status:'failed'},{id:'pay_B'},
      {order_id:'order_B'},{amount:1},{currency:'USD'}])
    assert.equal(await api.captured('order_A','pay_A',intent.amount),undefined)
  const raw=Buffer.from(JSON.stringify({event:'payment.captured',payload:{payment:{entity:payment}}}))
  for (const value of [{}, {event:'payment.captured',payload:{payment:{entity:{...payment,id:'bad'}}}}]) {
    const malformed=Buffer.from(JSON.stringify(value))
    assert.equal(api.event(malformed,sign(hook,malformed)),undefined)
  }
  const mac=sign(hook,raw)
  assert.deepEqual(api.event(raw,mac),{payment:'pay_A',order:'order_A'})
  assert.equal(api.event(Buffer.concat([raw,Buffer.from(' ')]),mac),undefined)
  assert.equal(api.event(raw,sign(secret,raw)),undefined)
})

test('owned reservation gates concurrent order creation and uncertain retries',async()=>{
  let reserved=false,calls=0
  const db={query:async (_sql:string,args:string[])=>{
    if(args[0]!=='owner') return {rows:[]}
    const fresh=!reserved
    reserved=true
    return {rows:[{...intent,fresh}]}
  }} as unknown as PoolClient
  const api=gateway(config,async (url,options)=>{
    calls++
    assert.equal(url,'https://api.razorpay.com/v1/orders')
    assert.equal(options?.redirect,'error')
    const body=JSON.parse(String(options?.body))
    assert.deepEqual(body,{amount:intent.amount,receipt:intent.id,currency:'INR'})
    return Response.json({...body,id:'order_A',status:'created'})
  })!
  const action={booking,action:'start'}
  const saved:string[]=[]
  const request=(user:string,body:object=action)=>prepare(db,user,Buffer.alloc(32),body,api,async (_,id)=>!!saved.push(id!))
  assert.equal((await request('other')).status,404)
  assert.equal((await request('owner',{...action,amount:1})).status,400)
  const replies=await Promise.all([request('owner'),request('owner')])
  assert.equal(calls,0)
  const results=await Promise.all(replies.map(r=>r.finish!()))
  assert.equal(results[0].state,'ordered')
  assert.deepEqual(saved,['order_A'])
  assert.equal(results[1].state,'creating')
  assert.equal(calls,1)
  const timeout=gateway(config,async()=>{throw Error()})!
  assert.equal((await start(intent,timeout,async id=>id===null)).state,'unknown')
  for(const state of ['unknown','expired','captured','review'])
    assert.equal((await start({...intent,fresh:false,state},api,async()=>false)).state,state)
  assert.equal(calls,1)
})


test('disabled public surface does not offer checkout', {skip:!!process.env.RAZORPAY_MODE},async t=>{
  const {app}=await import('./app.js')
  const server=app.listen(0,'127.0.0.1')
  t.after(()=>{server.close()})
  await new Promise<void>(resolve=>server.once('listening',resolve))
  const address=server.address()
  assert.ok(address && typeof address!=='string')
  const base='http://127.0.0.1:'+address.port
  assert.equal((await fetch(base+'/auth/payments')).status,401)
  assert.deepEqual(await (await fetch(base+'/auth/payment-config')).json(),{enabled:false,mode:'test'})
  assert.equal((await fetch(base+'/webhooks/razorpay-test',{method:'POST'})).status,503)
  assert.equal((await fetch(base+'/auth/test-payment',{method:'POST'})).status,403)
})


test('no matching hold prevents checkout and expired callback can still reach review',async()=>{
  let calls=0
  const api=gateway(config,async()=>{
    calls++
    return Response.json({id:'pay_Late',order_id:'order_Late',amount:intent.amount,currency:'INR',captured:true,status:'captured'})
  })!
  const db={query:async (_:string,args:unknown[])=>({rows:args[3]?[]:[{
    ...intent,fresh:false,state:'expired',order_id:'order_Late'
  }]})} as unknown as PoolClient
  const hash=Buffer.alloc(32)
  assert.equal((await prepare(db,'owner',hash,{booking,action:'start'},api)).status,404)
  assert.equal((await prepare(db,'owner',hash,{booking,action:'start',hold:randomUUID()},api)).status,400)
  assert.equal(calls,0)
  const proof={booking,action:'verify',payment:'pay_Late',signature:sign(secret,'order_Late|pay_Late')}
  const result=await prepare(db,'owner',hash,proof,api,undefined,async (order,payment,amount)=>{
    assert.deepEqual([order,payment,amount],['order_Late','pay_Late',intent.amount])
    return 'review'
  })
  assert.deepEqual(await result.finish!(),{state:'review'})
  assert.equal(calls,1)
})


test('test review scopes and input are server controlled',async()=>{
  const db={query:async (_:string,args:unknown[])=>({rows:[{result:args}]})} as unknown as PoolClient
  const hash=Buffer.alloc(32)
  const run=(role:string,staff:boolean,body:object)=>testReview(db,{role,id:'actor'},hash,staff,false,{},body)
  const request={booking,action:'request'}
  const decision={reference:booking,action:'cancel'}
  for (const role of ['admin','ops','support','partner','customer','marketing'])
    assert.equal((await run(role,true,decision)).status,403)
  assert.equal((await run('finance',false,request)).status,403)
  assert.equal((await run('customer',false,{...request,actor:'other'})).status,400)
  assert.equal((await run('customer',false,{...request,action:'cancel'})).status,400)
  assert.equal((await run('finance',true,{...decision,action:'refund'})).status,400)
  assert.deepEqual(await run('finance',true,decision),['actor',hash,true,booking,'cancel'])
  assert.deepEqual(await run('customer',false,request),['actor',hash,false,booking,'request'])
})

test('history scopes the query to the session and projects only ten customer records',async()=>{
  const user=randomUUID(), hash=Buffer.alloc(32), booking=randomUUID()
  const record={booking,title:'Demo',trip_date:'2030-01-01',paise:'1000000',currency:'INR',
    state:'captured',cancelled:true,expired:false}
  let calls=0
  const db={query:async(sql:string,args:unknown[])=>{
    calls++
    assert.match(sql,/customer_payment_history/)
    assert.deepEqual(args,[user,hash,booking,2])
    return {rows:Array(11).fill({...record,order_id:'private',payment:'private',token:hash,notes:'private'})}
  }} as unknown as PoolClient
  for (const query of [{user},{page:'0'},{page:'10001'},{page:['2']},{booking:'bad'},{booking:[booking]}])
    assert.equal((await paymentHistory(db,user,hash,query)).status,400)
  assert.equal(calls,0)
  assert.deepEqual(await paymentHistory(db,user,hash,{booking,page:'2'}),
    {status:200,items:{records:Array(10).fill(record),more:true}})
})
