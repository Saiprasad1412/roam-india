import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID,randomBytes} from 'node:crypto'
import {pool} from './db.js'
test('full batch confirmation, private reservations, atomic seat inventory and ordinary isolation', {skip:process.env.RUN_DB_TESTS!=='1'},async()=>{
 assert.ok(pool)
 const db=await pool.connect()
 try{
  await db.query('BEGIN')
  const batch=(await db.query("SELECT * FROM public_group_departures WHERE state='Filling up' AND remaining=capacity ORDER BY date LIMIT 1")).rows[0]
  assert.ok(batch);assert.equal(batch.booked,0)
  async function actor(){
   const id=randomUUID(),token=randomBytes(32)
   await db.query('INSERT INTO users(id,email,display_name,password_hash) VALUES($1,$2,$3,$4)',[id,id+'@example.invalid','Group QA','disabled'])
   await db.query("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval '1 hour')",[token,id])
   return {id,token}
  }
  const first=await actor(),second=await actor(); const others=await Promise.all(Array.from({length:10},()=>actor()))
  async function action(a:typeof first,op:string,id:string|null=null,seats:number|null=null,key:string|null=null){
   return (await db.query('SELECT demo_group_action($1,$2,$3,$4,$5,$6) AS result',[a.id,a.token,op,id,seats,key])).rows[0].result
  }
  async function state(){return (await db.query('SELECT * FROM public_group_departures WHERE id=$1',[batch.id])).rows[0]}
  const ordinary=(await db.query('SELECT customer_holds($1,$2,$3,$4,$5,$6) AS result',[first.id,first.token,'create',batch.id,1,randomUUID()])).rows[0].result
  assert.equal(ordinary.status,404)
  const key=randomUUID()
  const a=await action(first,'hold',batch.id,1,key)
  assert.equal(a.status,200);assert.equal(a.items[0].reservation,'Held');assert.equal((await state()).held,1)
  assert.equal((await action(first,'hold',batch.id,1,key)).items[0].id,a.items[0].id)
  assert.equal((await action(second,'pay_success',a.items[0].id)).status,404)
  assert.equal((await action(second,'history')).items.length,0)
  assert.equal((await action(second,'hold',batch.id,8,randomUUID())).status,400)
  assert.equal((await action(first,'pay_success',a.items[0].id)).status,200)
  assert.equal((await state()).booked,1);assert.equal((await state()).held,0);assert.equal((await state()).state,'Filling up')
  const b=await action(second,'hold',batch.id,1,randomUUID())
  assert.equal(b.status,200);assert.equal((await state()).state,'Filling up')
  assert.equal((await action(second,'pay_success',b.items[0].id)).status,200)
  for(const user of others){const h=await action(user,'hold',batch.id,1,randomUUID());assert.equal(h.status,200);assert.equal((await action(user,'pay_success',h.items[0].id)).status,200)}
  assert.equal((await state()).state,'Confirmed');assert.equal((await state()).booked,12);assert.equal((await state()).remaining,0)
  assert.equal((await action(first,'cancel',a.items[0].id)).status,409)
  assert.equal((await action(first,'history')).items.length,1)
 } finally {await db.query('ROLLBACK');db.release();await pool?.end()}
})

