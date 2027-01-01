import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID,randomBytes} from 'node:crypto'
import pg from 'pg'
import {validAdminPackage,validAdminGroup,adminCatalog} from './modules/adminCatalog.js'
test('admin input validation blocks malformed groups and packages',()=>{
 const group={slug:'test-tour',date:'2099-01-30',cutoff:'2099-01-28',capacity:12,price:7000}
 assert.equal(validAdminGroup(group,true),true);assert.equal(validAdminGroup({...group,capacity:0},true),false)
 assert.equal(validAdminGroup({...group,cutoff:'2099-01-31'},true),false)
 const tier={price:2500,stay:'Hotel',meals:'Breakfast',transport:'Shared',activities:'Walk',pace:'Timed route'}
 const pkg={title:'Example',destination:'araku',days:1,pickup:'Vizag',end_city:'Vizag',route_stops:['Vizag','Araku'],itinerary:[{day:1,title:'Visit',activities:['Walk'],overnight:'None'}],exclusions:'Tickets',tiers:{Essential:tier,Comfort:{...tier,price:3000},Luxury:{...tier,price:5000}}}
 assert.equal(validAdminPackage(pkg),true)
 assert.equal(validAdminPackage({...pkg,days:2}),false)
 assert.equal(validAdminPackage({...pkg,tiers:{...pkg.tiers,Luxury:{...tier,price:1}}}),false)
 assert.equal(validAdminPackage({...pkg,international:true}),false)
 const attraction={title:'Borra caves',description:'Cave visit',destination:'Araku Valley',image_key:'borra-caves',image_label:'Cave entrance',access_note:'Opening hours apply',gallery_photos:[{image_key:'araku-aerial',image_label:'Araku landscape'}]}
 const withPlace=(value:unknown)=>({...pkg,itinerary:[{...pkg.itinerary[0],places:[value]}]})
 assert.equal(validAdminPackage(withPlace(attraction)),true)
 assert.equal(validAdminPackage({...pkg,itinerary:[{...pkg.itinerary[0],sights:[attraction]}]}),true)
 for(const bad of [{...attraction,image_key:'https://external.invalid/photo'},{...attraction,destination:'x'.repeat(101)},{...attraction,access_note:'x'.repeat(301)},{...attraction,unknown:true},{...attraction,gallery_photos:[{image_key:'../secret',image_label:'Bad'}]},{...attraction,gallery_photos:[{image_key:'araku-aerial',image_label:''}]},{...attraction,gallery_photos:Array.from({length:5},(_,i)=>({image_key:'photo-'+i,image_label:'Photo'}))}]){
   assert.equal(validAdminPackage(withPlace(bad)),false)
 }
})

test('admin structured places and gallery are published and update atomically (rollback only)',{skip:process.env.RUN_DB_TESTS!=='1'||!process.env.ROAM_TEST_PROVISIONER_PASSWORD},async()=>{
 const pool=new pg.Pool({host:'127.0.0.1',port:55432,database:'travel_local',user:'travel_provisioner',password:process.env.ROAM_TEST_PROVISIONER_PASSWORD,max:1})
 const db=await pool.connect(),id=randomUUID(),other=randomUUID(),hash=randomBytes(32),code='admin-places-qa-'+randomUUID()
 try{
  assert.deepEqual((await db.query('SELECT current_database() AS database, inet_server_port() AS port, current_user AS role')).rows,[{database:'travel_local',port:55432,role:'travel_provisioner'}])
  await db.query('BEGIN')
  await db.query("INSERT INTO users(id,email,display_name,password_hash,role) VALUES($1,$2,'Admin place rollback QA','unusable','admin'),($3,$4,'Customer place rollback QA','unusable','customer')",[id,id+'@example.invalid',other,other+'@example.invalid'])
  await db.query("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES($1,$2,clock_timestamp()+interval '1 hour')",[hash,id])
  await db.query('SET LOCAL ROLE travel_app')
  const tier={price:2500,stay:'Hotel',meals:'Breakfast',transport:'Shared',activities:'Walk',pace:'Timed route'}
  const place={title:'Borra Caves',description:'Published cave visit',destination:'Araku Valley',image_key:'borra-caves',image_label:'Borra Caves',gallery_photos:[{image_key:'araku-aerial',image_label:'Araku landscape'}]}
  const pkg={title:'Synthetic admin places',destination:'araku',days:1,pickup:'Vizag',end_city:'Vizag',route_stops:['Vizag','Araku'],itinerary:[{day:1,title:'Visit',activities:['Walk'],overnight:'None',places:[place],sights:[place]}],exclusions:'Tickets',tiers:{Essential:tier,Comfort:{...tier,price:3000},Luxury:{...tier,price:5000}}}
  assert.equal((await adminCatalog(db,{id:other,role:'customer'},hash,false,{}, {op:'create',kind:'package',target:code,data:pkg})).status,403)
  assert.equal((await adminCatalog(db,{id,role:'admin'},hash,false,{}, {op:'create',kind:'package',target:code,data:pkg})).status,200)
  const read=async()=> (await db.query('SELECT itinerary FROM public_catalog WHERE slug=$1',[code])).rows[0].itinerary
  assert.deepEqual((await read())[0].places,[place])
  const changed={...place,access_note:'Opening hours apply',description:'Updated attraction description',gallery_photos:[{image_key:'araku-panorama',image_label:'Valley view'}]}
  const update={...pkg,itinerary:[{...pkg.itinerary[0],places:[changed],sights:[changed]}]}
  assert.equal((await adminCatalog(db,{id,role:'admin'},hash,false,{}, {op:'update',kind:'package',target:code,data:update})).status,200)
  assert.deepEqual((await read())[0].places,[changed])
  assert.deepEqual((await read())[0].sights,[changed])
  const invalid={...update,itinerary:[{...update.itinerary[0],places:[{...changed,gallery_photos:[{image_key:'https://external.invalid',image_label:'Bad'}]}]}]}
  assert.equal((await adminCatalog(db,{id,role:'admin'},hash,false,{}, {op:'update',kind:'package',target:code,data:invalid})).status,400)
  assert.deepEqual((await read())[0].places,[changed])
 }finally{await db.query('ROLLBACK');db.release();await pool.end()}
})
