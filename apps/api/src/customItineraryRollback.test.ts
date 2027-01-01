import assert from 'node:assert/strict'
import test from 'node:test'
import {randomUUID} from 'node:crypto'
import pg from 'pg'
import {trips} from './modules/trips.js'
import type {PlanInput} from '../../../contracts/trips.js'

test('optional custom day plan persists, rearranges, protects owner and legacy updates (rollback only)',{skip:process.env.RUN_DB_TESTS!=='1'||!process.env.ROAM_TEST_PROVISIONER_PASSWORD},async()=>{
 const password=process.env.ROAM_TEST_PROVISIONER_PASSWORD
 assert.ok(password,'Supply the existing local provisioner password privately for this rollback fixture test')
 const fixturePool=new pg.Pool({host:'127.0.0.1',port:55432,database:'travel_local',user:'travel_provisioner',password,max:1})
 const db=await fixturePool.connect(), user=randomUUID(),other=randomUUID()
 try{
  assert.deepEqual((await db.query('SELECT current_database() AS database, inet_server_port() AS port, inet_server_addr()::text AS host, current_user AS role')).rows,[{database:'travel_local',port:55432,host:'127.0.0.1/32',role:'travel_provisioner'}])
  await db.query('BEGIN')
  for(const id of [user,other])await db.query("INSERT INTO users(id,email,display_name,password_hash,role) VALUES($1,$2,'Local rollback QA','non-authentic rollback fixture','customer')",[id,id+'@example.invalid'])
  await db.query('SET LOCAL ROLE travel_app')
  assert.deepEqual((await db.query('SELECT current_user AS role, (SELECT rolsuper FROM pg_roles WHERE rolname=current_user) AS superuser')).rows,[{role:'travel_app',superuser:false}])
  const plan:PlanInput={destination:'Araku Valley / Visakhapatnam',slug:null,date:'2099-01-10',travelers:2,stay:'Hotel',meals:'Flexible',transport:'Private',custom_days:2,custom_stops:['Araku Valley','Visakhapatnam'],custom_services:[],custom_itinerary:[{stop:'Araku Valley',attractions:[' Coffee Museum ']},{stop:'Visakhapatnam',attractions:['RK Beach']}]}
  const created=await trips(db,user,false,{}, {action:'create',plan})
  assert.equal(created.status,200)
  const item=created.items![0]
  const id=item.id
  const itinerary=[{stop:'Araku Valley',attractions:['Coffee Museum']},{stop:'Visakhapatnam',attractions:['RK Beach']}]
  assert.deepEqual(item.custom_itinerary,itinerary)
  assert.deepEqual(item.custom_estimate?.breakdown,{stay:0,meals:0,transport:0,activities:0})
  assert.equal((await trips(db,other,true,{id},null)).status,404)
  const reversed=[...itinerary].reverse()
  assert.deepEqual((await trips(db,user,false,{id},{action:'update',plan:{...plan,custom_itinerary:reversed}})).items![0].custom_itinerary,reversed)
  const {custom_itinerary:_,...legacy}=plan
  assert.deepEqual((await trips(db,user,false,{id},{action:'update',plan:legacy})).items![0].custom_itinerary,reversed)
  assert.equal((await trips(db,user,false,{id},{action:'update',plan:{...legacy,custom_days:3}})).status,409)
  assert.equal((await trips(db,other,false,{id},{action:'update',plan})).status,404)
  assert.deepEqual((await trips(db,user,false,{id},{action:'update',plan:{...plan,custom_itinerary:null}})).items![0].custom_itinerary,null)
  const modular={...legacy,custom_services:['transport','stay'] as PlanInput['custom_services'],custom_preferences:{roomOccupancy:1 as const,roomCount:2,vehicleType:'suv' as const,vehicleCount:1,pickup:'door' as const,return:'route' as const,originCity:' Hyderabad ',budget:35000}}
  const updated=await trips(db,user,false,{id},{action:'update',plan:modular})
  assert.equal(updated.status,200)
  assert.deepEqual(updated.items![0].custom_preferences,{...modular.custom_preferences,originCity:'Hyderabad'})
  assert.deepEqual(updated.items![0].custom_estimate?.breakdown,{stay:4200,meals:0,transport:9200,activities:0})
  assert.equal((await trips(db,other,true,{id},null)).status,404)
  const {custom_preferences:__,...oldClient}=modular
  assert.deepEqual((await trips(db,user,false,{id},{action:'update',plan:oldClient})).items![0].custom_preferences,updated.items![0].custom_preferences)
  assert.equal((await trips(db,user,false,{id},{action:'update',plan:{...oldClient,travelers:3}})).status,409)
  assert.equal((await trips(db,user,false,{id},{action:'update',plan:{...modular,custom_preferences:{...modular.custom_preferences,roomCount:1}}})).status,400)
  assert.deepEqual((await trips(db,user,false,{id},{action:'update',plan:{...oldClient,custom_preferences:null}})).items![0].custom_preferences,null)
 }finally{await db.query('ROLLBACK');db.release();await fixturePool.end()}
})

test('package meal options and range are authoritative under owner-scoped runtime grants (rollback only)',{skip:process.env.RUN_DB_TESTS!=='1'||!process.env.ROAM_TEST_PROVISIONER_PASSWORD},async()=>{
 const fixturePool=new pg.Pool({host:'127.0.0.1',port:55432,database:'travel_local',user:'travel_provisioner',password:process.env.ROAM_TEST_PROVISIONER_PASSWORD,max:1})
 const db=await fixturePool.connect(),user=randomUUID(),other=randomUUID()
 try{
  assert.deepEqual((await db.query('SELECT current_database() AS database, inet_server_port() AS port, inet_server_addr()::text AS host, current_user AS role')).rows,[{database:'travel_local',port:55432,host:'127.0.0.1/32',role:'travel_provisioner'}])
  await db.query('BEGIN')
  for(const id of [user,other])await db.query("INSERT INTO users(id,email,display_name,password_hash,role) VALUES($1,$2,'Local rollback meal QA','non-authentic rollback fixture','customer')",[id,id+'@example.invalid'])
  await db.query('SET LOCAL ROLE travel_app')
  const published=(await db.query("SELECT slug,days,price,price_range,tiers FROM public_catalog WHERE tiers<>'{}'::jsonb")).rows
  assert.ok(published.length>=13)
  for(const tour of published){
   assert.deepEqual(tour.price_range,{min:tour.tiers.Essential.price,max:tour.tiers.Luxury.price+900*tour.days})
   assert.match(tour.tiers.Essential.meals,/Breakfast, lunch and dinner/)
   assert.ok(tour.tiers.Essential.plan_details.day_meals.every((s:string)=>/Breakfast, lunch and dinner/.test(s)))
   assert.equal(tour.tiers.Comfort.meal_price,600*tour.days)
   assert.equal(tour.tiers.Luxury.meal_price,900*tour.days)
  }
  const tour=published.find(t=>t.slug==='coffee-walk')!
  const base:PlanInput={destination:'Araku Valley',slug:'coffee-walk',tier:'Comfort',date:'2099-04-01',travelers:3,stay:'Flexible',meals:'Flexible',transport:'Flexible',start_mode:'door',origin_city:'Hyderabad',transfer_band:'unknown',meal_option:'included'}
  const created=await trips(db,user,false,{}, {action:'create',plan:base})
  assert.equal(created.status,200)
  const item=created.items![0], id=item.id
  assert.equal(item.meal_option,'included')
  assert.equal(item.price,tour.tiers.Comfort.price+600*tour.days)
  assert.equal(item.estimate,item.price!*3)
  assert.equal((await trips(db,other,true,{id},null)).status,404)
  const {meal_option:_,...legacy}=base
  assert.equal((await trips(db,user,false,{id},{action:'update',plan:legacy})).items![0].meal_option,'included')
  const self=await trips(db,user,false,{id},{action:'update',plan:{...base,meal_option:'self-arranged'}})
  assert.equal(self.items![0].estimate,tour.tiers.Comfort.price*3)
  const luxury=await trips(db,user,false,{id},{action:'update',plan:{...base,tier:'Luxury',meal_option:'included'}})
  assert.equal(luxury.items![0].estimate,(tour.tiers.Luxury.price+900*tour.days)*3)
  const essential={...base,tier:'Essential' as const,start_mode:'meetup' as const,origin_city:null,transfer_band:null}
  assert.equal((await trips(db,user,false,{id},{action:'update',plan:{...essential,meal_option:'self-arranged'}})).status,400)
  const included=await trips(db,user,false,{id},{action:'update',plan:{...essential,meal_option:'included'}})
  assert.equal(included.items![0].estimate,tour.tiers.Essential.price*3)
  const checkout=await db.query("SELECT tier_snapshot,price FROM demo_checkout WHERE user_id=$1 AND draft=$2",[user,id])
  assert.equal(checkout.rows[0].tier_snapshot.meal_option,'included')
  assert.equal(checkout.rows[0].price,tour.tiers.Essential.price)
  assert.equal((await trips(db,user,false,{id},{action:'update',plan:{...base,price:1}})).status,400)
 }finally{await db.query('ROLLBACK');db.release();await fixturePool.end()}
})

test('published draft estimate follows authoritative price and traveller changes (rollback only)',{skip:process.env.RUN_DB_TESTS!=='1'||!process.env.ROAM_TEST_PROVISIONER_PASSWORD},async()=>{
 const fixturePool=new pg.Pool({host:'127.0.0.1',port:55432,database:'travel_local',user:'travel_provisioner',password:process.env.ROAM_TEST_PROVISIONER_PASSWORD,max:1})
 const db=await fixturePool.connect(),user=randomUUID(),other=randomUUID()
 try{
  assert.deepEqual((await db.query('SELECT current_database() AS database, inet_server_port() AS port, current_user AS role')).rows,[{database:'travel_local',port:55432,role:'travel_provisioner'}])
  await db.query('BEGIN')
  for(const id of [user,other])await db.query("INSERT INTO users(id,email,display_name,password_hash,role) VALUES($1,$2,'Rollback price QA','non-authentic rollback fixture','customer')",[id,id+'@example.invalid'])
  await db.query('SET LOCAL ROLE travel_app')
  const {rows:[tour]}=await db.query("SELECT slug,price,place FROM public_catalog WHERE region='Kerala' ORDER BY CASE WHEN slug='lake-cruise' THEN 0 ELSE 1 END,slug LIMIT 1")
  assert.ok(tour)
  const plan:PlanInput={destination:tour.place,slug:tour.slug,date:'2099-05-10',travelers:2,stay:'Flexible',meals:'Vegetarian',transport:'Private'}
  const result=await trips(db,user,false,{}, {action:'create',plan})
  assert.equal(result.status,200)
  const item=result.items![0]
  assert.equal(item.price,tour.price)
  assert.equal(item.estimate,tour.price*2)
  assert.equal(item.archived,false)
  assert.equal((await trips(db,other,true,{id:item.id},null)).status,404)
  const updated=await trips(db,user,false,{id:item.id},{action:'update',plan:{...plan,travelers:3}})
  assert.equal(updated.status,200)
  assert.equal(updated.items![0].estimate,tour.price*3)
 }finally{await db.query('ROLLBACK');db.release();await fixturePool.end()}
})
