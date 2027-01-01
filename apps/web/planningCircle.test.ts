import test from 'node:test'
import assert from 'node:assert/strict'
import {parseCircleReport,circlePermissions,validCircleCode,validCircleDate,circleDateBounds,validCircleTitle} from './src/features/planningCircle'
import {customerReturn} from './src/lib/customerNavigation'
const id='deadbeef-0000-4000-8000-0123456789ab'
const code='a'.repeat(43)
const summary={id,title:'Test trip',role:'owner',archived:false,memberCount:1}
const board={...summary,members:[],invites:[],options:[{id,kind:'package',value:'coffee-walk',label:'Araku',available:true,approvals:1,approvedByMe:true,private_id:'SECRET'}]}
test('report projects only expected public options and anonymous fields, invite code only on explicit successful owner invite',()=>{
 const raw={boards:[summary],board,inviteCode:code,private_token:'SECRET'}
 const plain=parseCircleReport(raw)!
 assert.ok(plain)
 assert.ok(!JSON.stringify(plain).includes('SECRET')&&!('inviteCode' in plain))
 assert.equal(parseCircleReport({report:raw},true)?.inviteCode,code)
 assert.equal(parseCircleReport({...raw,board:{...board,role:'member'}},true)?.inviteCode,undefined)
 assert.equal(parseCircleReport({...raw,board:{...board,role:'member',members:[{id,label:'Person',active:true}]}}),null)
 assert.equal(parseCircleReport({...raw,board:{...board,options:[{...board.options[0],value:'../private'}]}}),null)
})
test('exact code, title, India date, public return constraints and owner permissions',()=>{
 assert.equal(validCircleCode(code),true);assert.equal(validCircleCode(code+'a'),false);assert.equal(validCircleCode('https://example.com'),false)
 assert.equal(validCircleTitle('x'.repeat(60)),true);assert.equal(validCircleTitle('x'.repeat(61)),false)
 const now=Date.parse('2027-01-01T19:00:00Z')
 assert.equal(circleDateBounds(now).min,'2027-01-03');assert.equal(validCircleDate('2027-02-29',now),false)
 assert.equal(validCircleDate('2027-01-03',now),true)
 assert.equal(circlePermissions({...summary,role:'owner'}).manage,true)
 assert.deepEqual(circlePermissions({...summary,role:'owner',archived:true}),{manage:false,vote:false,leave:false})
 assert.deepEqual(circlePermissions({...summary,role:'member'}),{manage:false,vote:true,leave:true})
 assert.equal(customerReturn('?returnTo=%2Fcollaborate'),'/collaborate')
 assert.equal(customerReturn('?returnTo=%2Fcollaborate%3Fcode%3D'+code),'/account')
})
