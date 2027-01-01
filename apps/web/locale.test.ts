import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeLocale,LOCALE_KEY} from './src/lib/locale'
import {shellText,shellTelugu} from './src/lib/shellLocale'
import {authText} from './src/features/authLocale'
test('locale preference permits only a fixed enum and defaults to English',()=>{
 assert.equal(normalizeLocale('te'),'te');for(const invalid of [null,undefined,{},'en','telugu','../te','private text'])assert.equal(normalizeLocale(invalid),'en');assert.equal(LOCALE_KEY,'roam-ui-locale-v1')
})
test('common nav, account and footer translations use actual Telugu script and preserve English',()=>{
 for(const label of ['Destinations','Tour Packages','Join a Trip','Wishlist','Sign In','Sign out','Trip Planning Circle','Help Centre','Privacy Policy','Back to top']){assert.match(shellText(label,'te'),/[\u0c00-\u0c7f]/);assert.equal(shellText(label,'en'),label)}
 assert.equal(shellText('Untranslated catalogue entry','te'),'Untranslated catalogue entry');assert.ok(Object.keys(shellTelugu).length>50)
})
test('authentication errors and login actions have genuine Telugu text without translating enum values',()=>{
 for(const text of ['Sign in','Create account','Email or password is incorrect.','Use 12 to 128 characters.','Forgot password?']){assert.match(authText(text,'te'),/[\u0c00-\u0c7f]/);assert.equal(authText(text,'en'),text)}
 assert.equal(authText('customer','te'),'customer')
})
