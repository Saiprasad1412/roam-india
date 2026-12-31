import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {pool} from './db.js'
import {wishlist} from './modules/wishlist.js'
test('wishlist heart intents toggle and isolate full collection in rollback-only transaction',{skip:process.env.RUN_DB_TESTS!=='1'},async()=>{
 assert.ok(pool)
 const db=await pool.connect()
 try{
  await db.query('BEGIN')
  const slug=(await db.query('SELECT slug FROM public_catalog ORDER BY slug LIMIT 1')).rows[0].slug
  const actor=async()=>{const id=randomUUID();await db.query('INSERT INTO users(id,email,display_name,password_hash) VALUES($1,$2,$3,$4)',[id,id+'@example.invalid','Wishlist QA','disabled']);return id}
  const a=await actor(),b=await actor()
  assert.deepEqual((await wishlist(db,a,true,null)).items,[])
  const saved=await wishlist(db,a,false,{slug,saved:true})
  assert.equal(saved.status,200);assert.equal(saved.items?.length,1);assert.equal(saved.items?.[0].slug,slug)
  assert.deepEqual((await wishlist(db,a,false,{slug,saved:true})).items,saved.items)
  assert.deepEqual((await wishlist(db,b,true,null)).items,[])
  assert.deepEqual((await wishlist(db,a,false,{slug,saved:false})).items,[])
  assert.deepEqual((await wishlist(db,a,true,null)).items,[])
 }finally{await db.query('ROLLBACK');db.release();await pool?.end()}
})