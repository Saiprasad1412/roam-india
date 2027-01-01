import test from 'node:test'
import assert from 'node:assert/strict'
import type {PoolClient} from 'pg'
import {accountSummary} from './modules/accountSummary.js'
const user={id:'deadbeef-0000-4000-8000-0123456789ab',name:'Demo',email:'demo@example.invalid',role:'customer',password_hash:'NO'}
test('single owner transaction queries, bounded list, no free text or secrets, strict scope',async()=>{
 const calls:{sql:string;args:unknown[]}[]=[]
 const fake={query:async(sql:string,args:unknown[])=>{
  calls.push({sql,args})
  if(sql.includes('demo_group_action'))return {rows:[{result:{status:200,items:[{id:'a',seats:1,date:'2027-01-01',held_until:'2027-01-01T00:00:00Z',reservation:'Held',state:'Filling up',request_key:'NO'}]}}]}
  return {rows:sql.includes('support_tickets')?Array(501).fill({id:'a'}):[]}
 }} as unknown as PoolClient
 const hash=Buffer.alloc(32)
 assert.equal((await accountSummary(fake,{...user,role:'admin'},hash,{})).status,403)
 assert.equal((await accountSummary(fake,user,hash,{user:'other'})).status,400)
 assert.equal(calls.length,0)
 const result=await accountSummary(fake,user,hash,{})
 assert.equal(result.status,200)
 assert.equal(result.report?.sections.support.records.length,500)
 assert.equal(result.report?.sections.support.truncated,true)
 assert(!JSON.stringify(result).includes('NO'))
 assert(calls.every(c=>c.args[0]===user.id))
 assert(calls.filter(c=>c.sql.includes('LIMIT 501')).length===4)
 assert(calls.every(c=>!/(INSERT|UPDATE|DELETE)\s/i.test(c.sql)))
})
