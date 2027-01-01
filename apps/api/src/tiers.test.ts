import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {pool} from './db.js'
import {trips,validPlan,indiaToday,customEstimate,transferEstimate} from './modules/trips.js'
import {bookings} from './modules/bookings.js'
const future=new Date(Date.now()+86400000*10).toISOString().slice(0,10)
const base={destination:'Madurai',slug:'south-madurai-kodai',date:future,travelers:2,stay:'Flexible',meals:'Flexible',transport:'Flexible'}
test('tier only accepted when valid and a package is supplied',()=>{
 assert.ok(validPlan({...base,tier:'Essential'},indiaToday()))
 assert.equal(validPlan({...base,tier:'Luxury'},indiaToday()),false)
 assert.equal(validPlan({...base,tier:'Fake'},indiaToday()),false)
 assert.equal(validPlan({...base,tier:'Comfort',slug:null},indiaToday()),false)
 assert.equal(validPlan({...base,tier:'Comfort',price:1},indiaToday()),false)
})
test('optional services and pickup estimate never charge unselected services',()=>{
 const plan={...base,slug:null,custom_days:4,custom_stops:['Gokarna','Udupi'],custom_services:[] as ('stay'|'meals'|'transport'|'activities')[]}
 assert.deepEqual(customEstimate(plan),{low:0,high:0,breakdown:{stay:0,meals:0,transport:0,activities:0}})
 const only=customEstimate({...plan,custom_services:['transport']})!
 assert.equal(only.breakdown.stay,0);assert.equal(only.breakdown.meals,0);assert.ok(only.breakdown.transport>0);assert.equal(only.breakdown.activities,0)
 const extra=customEstimate({...plan,custom_services:['activities','meals']})!
 assert.ok(extra.breakdown.activities>0&&extra.breakdown.meals>0);assert.equal(extra.breakdown.transport,0)
 assert.equal(validPlan({...plan,custom_services:['transport','transport']}),false)
 assert.equal(transferEstimate({...base,start_mode:'door',origin_city:'Hyderabad',transfer_band:'unknown'}),null)
 assert.ok(transferEstimate({...base,start_mode:'door',origin_city:'Hyderabad',transfer_band:'intercity'})!.high>0)
 assert.equal(validPlan({...base,tier:'Essential',start_mode:'door',origin_city:'Hyderabad',transfer_band:'intercity'}),false)
 assert.equal(validPlan({...base,tier:'Essential',meal_option:'self-arranged'}),false)
 assert.ok(validPlan({...base,tier:'Essential',meal_option:'included'}))
 assert.equal(validPlan({...base,meal_option:'included'}),false)
 assert.equal(validPlan({...base,slug:null,meal_option:'included'}),false)
 for(const tier of ['Comfort','Luxury'] as const){const privatePlan={...base,tier,start_mode:'door',origin_city:'Hyderabad',transfer_band:'intercity'};assert.ok(validPlan({...privatePlan,meal_option:'included'}));assert.ok(validPlan({...privatePlan,meal_option:'self-arranged'}));assert.equal(validPlan({...privatePlan,meal_option:'forged'}),false)}
 for(const tier of ['Comfort','Luxury'] as const)assert.ok(validPlan({...base,tier,start_mode:'door',origin_city:'Hyderabad',transfer_band:'intercity'}))
 assert.equal(validPlan({...base,tier:'Comfort',start_mode:'door',origin_city:'',transfer_band:'unknown'}),false)
})
test('runtime DB price, selection, revision and snapshots, rolled back', {skip:process.env.RUN_DB_TESTS!=='1'},async()=>{
 assert.ok(pool)
 const db=await pool.connect()
 try{
  await db.query('BEGIN')
  const actor=randomUUID()
  await db.query('INSERT INTO users(id,email,display_name,password_hash) VALUES($1,$2,$3,$4)',[actor,actor+'@example.invalid','Tier QA','disabled'])
  const expectedActive=['andhra-krishna-godavari-ghats','bhadrachalam-papikondalu','coffee-walk','hill-trails','hyderabad-food-day','karnataka-grand-circuit','karnataka-mysuru-coffee-trails','karnataka-vijayanagara-royal','kerala-grand-journey','kerala-hills-houseboat','kodaikanal-lakes-forests','old-city-2027','ooty-coonoor-nilgiris','rayalaseema-sacred-shrines','south-madurai-kodai','south-rameswaram-loop','south-vizag-araku-2027','south-warangal-day-2027','tamil-nadu-sacred-trails','tamil-nadu-temple-coast']
  const inventory=(await db.query('SELECT slug,days,itinerary,tiers FROM public_catalog WHERE slug=ANY($1::text[]) ORDER BY slug',[expectedActive])).rows
  assert.deepEqual(inventory.map(tour=>tour.slug),expectedActive)
  for(const tour of inventory){assert.equal(tour.itinerary.length,tour.days);assert.ok(tour.itinerary.every((d:{sights:{title:string;description:string}[];activities:string[]})=>Array.isArray(d.sights)&&d.sights.every(s=>s.title&&s.description)&&(d.sights.length>0||(Array.isArray(d.activities)&&d.activities.some(a=>/transfer|drive|road|travel|return/i.test(a))))))
    for(const name of ['Essential','Comfort','Luxury']){const offer=tour.tiers[name];assert.ok(offer.pace&&offer.plan_details.dining&&Array.isArray(offer.plan_details.stay_facilities)&&(tour.days===1||offer.plan_details.stay_facilities.length)&&offer.plan_details.vehicle_features.length&&offer.plan_details.activity_policy);assert.ok(tour.days===1||offer.plan_details.stay_images.length>0);assert.equal(offer.plan_details.day_meals.length,tour.days);assert.equal(offer.plan_details.day_schedule.length,tour.days);assert.equal(offer.plan_details.day_logistics.length,tour.days);
      const logistics=offer.plan_details.day_logistics.join(' ')
      const itinerary=JSON.stringify(tour.itinerary)
      assert.doesNotMatch(itinerary,/(?:shared (?:coach|cab|road return|transfer)|independent transfer|self-arranged visit|walk at your own pace)/i)
      if(name==='Essential'){assert.match(logistics,/common/i);assert.match(logistics,/shared/i);assert.doesNotMatch(logistics,/door pickup/i)}
      else {assert.match(logistics,/door pickup/i);assert.match(logistics,/door return|door pickup and return/i);assert.match(logistics,/quote/i);assert.doesNotMatch(logistics,/shared (?:coach|cab|road return|transfer)|common meetup/i);assert.match(logistics,name==='Luxury'?/premium private vehicle/i:/private AC car/i)}}}
  const row=(await db.query("SELECT tiers FROM public_catalog WHERE slug=$1",[base.slug])).rows[0]
  assert.equal(row.tiers.Essential.price,9900)
  assert.equal(row.tiers.Comfort.price,12900)
  assert.equal(row.tiers.Luxury.price,17500)
  const expected=row.tiers.Luxury.price
  assert.ok(expected>row.tiers.Comfort.price&&row.tiers.Comfort.price>row.tiers.Essential.price)
  const made=await trips(db,actor,false,{}, {action:'create',plan:{...base,tier:'Essential'}})
  assert.equal(made.status,200)
  const draft=made.items![0]
  assert.equal(draft.tier,'Essential'); assert.equal(draft.price,row.tiers.Essential.price); assert.equal(draft.estimate,row.tiers.Essential.price*2)
  const reviewed=await bookings(db,actor,true,{draft:draft.id},null)
  assert.equal(reviewed.status,200)
  const preview=reviewed.items![0]
  assert.equal(preview.price,row.tiers.Essential.price); assert.equal(preview.tier,'Essential');assert.ok(preview.tier_snapshot?.pace?.includes('Scheduled'));assert.ok(preview.tier_snapshot?.plan_details?.dining);assert.match(preview.tier_snapshot!.plan_details!.day_logistics![0],/fixed common meetup/i)
  const changed=await trips(db,actor,false,{id:draft.id},{action:'update',plan:{...base,tier:'Essential',travelers:3}})
  assert.equal(changed.status,200)
  assert.equal((await bookings(db,actor,false,{}, {action:'create',draft:draft.id,revision:preview.revision,key:randomUUID()})).status,409)
  const latest=(await bookings(db,actor,true,{draft:draft.id},null)).items![0]
  const order=await bookings(db,actor,false,{}, {action:'create',draft:draft.id,revision:latest.revision,key:randomUUID()})
  assert.equal(order.status,200); assert.equal(order.items![0].tier,'Essential');assert.ok(order.items![0].tier_snapshot?.pace?.includes('Scheduled')); assert.equal(order.items![0].total,row.tiers.Essential.price*3);assert.deepEqual(order.items![0].tier_snapshot?.plan_details?.day_logistics,latest.tier_snapshot?.plan_details?.day_logistics)
  const custom=await trips(db,actor,false,{}, {action:'create',plan:{...base,slug:null,custom_days:4,custom_stops:['Gokarna','Udupi','Mangaluru']}})
  assert.equal(custom.status,200)
  assert.deepEqual(custom.items![0].custom_stops,['Gokarna','Udupi','Mangaluru'])
  assert.ok(custom.items![0].custom_estimate!.high>custom.items![0].custom_estimate!.low)
  assert.equal((await bookings(db,actor,true,{draft:custom.items![0].id},null)).status,404)
  const only=await trips(db,actor,false,{}, {action:'create',plan:{...base,slug:null,custom_days:4,custom_stops:['Mangaluru'],custom_services:['transport']}})
  assert.equal(only.status,200)
  assert.ok(only.items![0].custom_estimate!.breakdown.transport>0);assert.equal(only.items![0].custom_estimate!.breakdown.stay,0)
  const rejected=await trips(db,actor,false,{}, {action:'create',plan:{...base,tier:'Essential',start_mode:'door',origin_city:'Hyderabad',transfer_band:'intercity'}})
  assert.equal(rejected.status,400)
  const door=await trips(db,actor,false,{}, {action:'create',plan:{...base,tier:'Luxury',start_mode:'door',origin_city:'Hyderabad',transfer_band:'intercity'}})
  assert.equal(door.status,200);assert.equal(door.items![0].start_mode,'door');assert.equal(door.items![0].price,row.tiers.Luxury.price)
  assert.ok(door.items![0].transfer_estimate!.high>0)
  assert.equal((await bookings(db,actor,true,{draft:door.items![0].id},null)).status,404)
  const changedDoor=await trips(db,actor,false,{id:door.items![0].id},{action:'update',plan:{...base,tier:'Luxury',start_mode:'meetup'}})
  assert.equal(changedDoor.status,400);assert.equal((await bookings(db,actor,true,{draft:door.items![0].id},null)).status,404)

 } finally {await db.query('ROLLBACK');db.release();await pool?.end()}
})
