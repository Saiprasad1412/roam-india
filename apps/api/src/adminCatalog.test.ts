import test from 'node:test'
import assert from 'node:assert/strict'
import {validAdminPackage,validAdminGroup} from './modules/adminCatalog.js'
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
})
