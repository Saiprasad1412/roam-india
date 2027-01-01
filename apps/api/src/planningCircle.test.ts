import test from 'node:test'
import assert from 'node:assert/strict'
import {circleArgs,planningCircle} from './modules/planningCircle.js'
import {digest} from './modules/security.js'
const id='12345678-1234-1234-1234-123456789abc'
test('circle requests accept only exact bounded actions and forbid arbitrary query or identity',()=>{
 assert.equal(circleArgs(true,{},null)?.op,'list')
 assert.equal(circleArgs(true,{id},null)?.op,'detail')
 assert.equal(circleArgs(true,{id:[id]},null),undefined)
 assert.equal(circleArgs(false,{id},{action:'create',title:'Weekend'}),undefined)
 assert.equal(circleArgs(false,{}, {action:'create',title:'My group',role:'owner'}),undefined)
 assert.equal(circleArgs(false,{}, {action:'create',title:'https://bad.example'}),undefined)
 assert.equal(circleArgs(false,{}, {action:'create',title:'test@example.invalid'}),undefined)
 assert.equal(circleArgs(false,{}, {action:'create',title:'x'.repeat(61)}),undefined)
 assert.equal(circleArgs(false,{}, {action:'vote',id,target:id,approved:'true'}),undefined)
 assert.equal(circleArgs(false,{}, {action:'vote',id,target:id,approved:true})?.payload.approved,true)
})
test('one-use invite never reaches SQL in raw form; returned only on successful invite',async()=>{
 const params:unknown[][]=[]
 const db={query:async(_sql:string,p:unknown[])=>{params.push(p);return {rows:[{result:{status:200,report:{}}}]}}} as never
 const invite=await planningCircle(db,id,Buffer.alloc(32),false,{}, {action:'invite',id})
 const secret=invite.report.inviteCode
 assert.match(secret,/^[A-Za-z0-9_-]{43}$/)
 assert.deepEqual(params[0][6],digest(secret))
 assert.ok(!params[0].includes(secret))
 const redeemed=await planningCircle(db,id,Buffer.alloc(32),false,{}, {action:'redeem',code:secret})
 assert.equal(redeemed.report.inviteCode,undefined)
 assert.deepEqual(params[1][6],digest(secret))
 const denied={query:async()=>({rows:[{result:{status:409}}]})} as never
 assert.deepEqual(await planningCircle(denied,id,Buffer.alloc(32),false,{}, {action:'invite',id}),{status:409})
})