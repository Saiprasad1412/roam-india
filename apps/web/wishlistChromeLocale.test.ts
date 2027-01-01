import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {wishlistChromeTelugu,wishlistChromeText} from './src/features/wishlistChromeLocale'
import {privateText} from './src/features/privateLocale'
test('each public wishlist message preserves the pre-split exact Telugu and English labels',()=>{
 const labels=Object.keys(wishlistChromeTelugu)
 assert.equal(labels.length,18)
 for(const text of labels){assert.equal(wishlistChromeText('en',text),text);assert.equal(wishlistChromeText('te',text),privateText('te',text));assert.match(wishlistChromeText('te',text),/[\u0c00-\u0c7f]/)}
 assert.equal(wishlistChromeText('te','constructor'),'constructor')
 assert.equal(wishlistChromeText('te','a private title'),'a private title')
})
test('public wishlist module does not import full private page dependencies',()=>{
 const publicSource=readFileSync(new URL('./src/features/Wishlist.tsx',import.meta.url),'utf8')
 const privateSource=readFileSync(new URL('./src/features/SavedTrips.tsx',import.meta.url),'utf8')
 const page=readFileSync(new URL('./src/app/wishlist/page.tsx',import.meta.url),'utf8')
 assert.doesNotMatch(publicSource,/privateLocale|discoveryLocale|journey-tools|SharePlanningSummary/)
 assert.match(privateSource,/privateLocale/)
 assert.match(privateSource,/useWishlist\(\)/)
 assert.match(privateSource,/WishlistHeart/)
 assert.match(page,/features\/SavedTrips/)
 assert.match(page,/WishlistProvider/)
})
