import test from 'node:test'
import assert from 'node:assert/strict'
import {accountText} from './src/features/accountLocale'
import {circleText} from './src/features/circleLocale'
test('account privacy and security translated labels preserve the English source and raw enum fallback',()=>{
 for(const s of ['Account security','New password','Your session changed. Sign in again.','Account deletion','Download account summary (JSON)']){assert.match(accountText('te',s),/[\u0c00-\u0c7f]/);assert.equal(accountText('en',s),s)}
 assert.equal(accountText('te','customer'),'customer')
})
test('circle labels are genuine Telugu but codes, UUIDs and source catalogue content are never translated',()=>{
 for(const s of ['Generate invite code','Used','Revoked','Expired','Leave circle','Archive circle','Traveller 2'])assert.match(circleText('te',s),/[\u0c00-\u0c7f]/)
 const code='A'.repeat(43);assert.equal(circleText('te',code),code);assert.equal(circleText('te','Gokarna & coastal Karnataka'),'Gokarna & coastal Karnataka')
})
