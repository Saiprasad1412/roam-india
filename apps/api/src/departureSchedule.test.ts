import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID,randomBytes} from 'node:crypto'
import {pool} from './db.js'
test('ordinary departure hold and release use live remaining inventory, rolled back',{skip:process.env.RUN_DB_TESTS!=='1'},async()=>{
 assert.ok(pool)
 const db=await pool.connect()
 try{
  await db.query('BEGIN')
  const trip=(await db.query('SELECT id,remaining FROM public_departures WHERE remaining>=2 ORDER BY date LIMIT 1')).rows[0]
  assert.ok(trip)
  const actor=randomUUID(),token=randomBytes(32),key=randomUUID()
  await db.query('INSERT INTO users(id,email,display_name,password_hash) VALUES($1,$2,$3,$4)',[actor,actor+'@example.invalid','Departure QA','disabled'])
  await db.query("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval '1 hour')",[token,actor])
  const call=async(op:string,id:string,seats:number|null,nonce:string|null)=>(await db.query('SELECT customer_holds($1,$2,$3,$4,$5,$6) AS result',[actor,token,op,id,seats,nonce])).rows[0].result
  const remaining=async()=>(await db.query('SELECT remaining FROM public_departures WHERE id=$1',[trip.id])).rows[0].remaining
  const hold=await call('create',trip.id,2,key)
  assert.equal(hold.status,200)
  assert.equal(await remaining(),trip.remaining-2)
  assert.equal((await call('create',trip.id,2,key)).items[0].id,hold.items[0].id)
  const released=await call('release',hold.items[0].id,null,null)
  assert.equal(released.status,200)
  assert.equal(released.items[0].status,'released')
  assert.equal(await remaining(),trip.remaining)
 }finally{await db.query('ROLLBACK');db.release();await pool?.end()}
})