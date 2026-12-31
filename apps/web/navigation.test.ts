import assert from 'node:assert/strict'
import test from 'node:test'
import { customerReturn, groups } from './src/lib/customerNavigation'

const id='deadbeef-0000-4000-8000-0123456789ab'
test('customer routes survive login and registration without permitting arbitrary redirects',()=>{
  const paths=groups.flatMap(([,links])=>links.map(([href])=>String(href))).filter(path=>path.startsWith('/'))
  for (const path of [...paths,'/packages/lake-cruise','/group-departures/'+id,'/customize?package=lake-cruise',
    ...['checkout?draft','payments?booking','bookings?id','support?id','support?booking','customize?id'].map(p=>'/'+p+'='+id)])
    assert.equal(customerReturn('?returnTo='+encodeURIComponent(path)),path)
  for (const path of ['//example.invalid','/\\example.invalid','/workspace','/packages/..','/packages/%2f','/group-departures/invalid','/group-departures/'+id+'?next=//example.invalid','/group-departures/'+id+'/extra','/login','/support?id=bad','/checkout?draft='+id+'&amount=1','/payments?booking='+ '-'.repeat(36)])
    assert.equal(customerReturn('?returnTo='+encodeURIComponent(path)),'/account')
  assert.equal(customerReturn('?returnTo=/holds&returnTo=/trips'),'/account')
})
