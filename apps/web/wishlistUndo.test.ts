import test from 'node:test'
import assert from 'node:assert/strict'
import {confirmedWishlistUndo} from './src/features/wishlistView'
test('confirmed save and removal both produce inverse undo; unconfirmed or unchanged never do',()=>{
 assert.equal(confirmedWishlistUndo(false,true,true),false)
 assert.equal(confirmedWishlistUndo(true,false,false),true)
 assert.equal(confirmedWishlistUndo(false,false,true),null)
 assert.equal(confirmedWishlistUndo(true,true,false),null)
 assert.equal(confirmedWishlistUndo(true,true,true),null)
 assert.equal(confirmedWishlistUndo(false,false,false),null)
})
