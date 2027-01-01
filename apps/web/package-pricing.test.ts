import test from 'node:test'
import assert from 'node:assert/strict'
import {packageEstimate,packageReturnPath,restoredPackageSelection,validTravellers,packageMealChoice,packageMealPrice,packageMealExtra,packagePriceRange} from './src/features/packagePricing'
test('package totals update exactly for every tier and selected traveller count',()=>{
 assert.deepEqual(packageEstimate(5999,2),{perPerson:5999,travellers:2,subtotal:11998})
 assert.equal(packageEstimate(8500,2)?.subtotal,17000)
 assert.equal(packageEstimate(11900,2)?.subtotal,23800)
 assert.equal(packageEstimate(11900,3)?.subtotal,35700)
 assert.equal(packageEstimate(5999,1)?.subtotal,5999)
 for(const invalid of [0,-1,13,1.5,NaN,Infinity,'2',undefined])assert.equal(packageEstimate(5999,invalid),null)
 assert.equal(packageEstimate(Number.MAX_SAFE_INTEGER,12),null)
 assert.equal(validTravellers(12),true)
})
test('guest return restores only bounded public style and party/date identifiers',()=>{
 const departure='12345678-abcd-1234-abcd-123456789abc'
 assert.deepEqual(restoredPackageSelection({tier:'Comfort',travelers:'2',departure}),{tier:'Comfort',travellers:2,departure})
 assert.deepEqual(restoredPackageSelection({tier:['Luxury'],travelers:'999',departure:'not-id'}),{tier:'Essential',travellers:1,departure:undefined})
 assert.equal(packageReturnPath('coffee-walk','Luxury',2,departure),`/packages/coffee-walk?tier=Luxury&travelers=2&departure=${departure}#departures`)
 assert.equal(packageReturnPath('//evil.invalid','Luxury',2),'/packages')
 assert.equal(packageReturnPath('coffee-walk','Luxury',13),'/packages')
})

test('all meal options and catalogue range derive from the same base and trip length',()=>{
 const offer=(price:number)=>({price,stay:'stay',meals:'meals',transport:'transport',activities:'activities'})
 assert.equal(packageMealChoice('Essential','self-arranged'),'included')
 assert.equal(packageMealChoice('Comfort',undefined),'self-arranged')
 assert.equal(packageMealPrice(offer(5999),'Essential','included',3),5999)
 assert.equal(packageMealPrice(offer(5999),'Essential','self-arranged',3),null)
 assert.equal(packageMealPrice(offer(8500),'Comfort','self-arranged',3),8500)
 assert.equal(packageMealPrice(offer(8500),'Comfort','included',3),10300)
 assert.equal(packageMealPrice(offer(11900),'Luxury','included',3),14600)
 assert.equal(packageMealExtra('Luxury',3),2700)
 const tour={price:5999,days:3,tiers:{Essential:offer(5999),Comfort:offer(8500),Luxury:offer(11900)}} as import('../../contracts/catalog').Tour
 assert.deepEqual(packagePriceRange(tour),{min:5999,max:14600})
 assert.deepEqual(packagePriceRange({...tour,tiers:undefined,price_range:{min:5999,max:14600}}),{min:5999,max:14600})
})
