import test from 'node:test'
import assert from 'node:assert/strict'
import {draftShareSummary,emptyDraftShare,shortlistCopy,shareOrigin} from './src/features/safeShare'
import type {PlanInput} from '../../contracts/trips'
const privatePlan={slug:null,destination:'PRIVATE ADDRESS',date:'2027-05-03',travelers:2,stay:'Hotel',meals:'Flexible',transport:'Private',notes:'PRIVATE NOTE',origin_city:'PRIVATE ORIGIN',id:'PRIVATE ID',token:'SECRET TOKEN',custom_stops:['Hyderabad','PRIVATE HOME',' Munnar '],custom_days:3,custom_services:['stay','activities'],custom_itinerary:[{stop:'Hyderabad',attractions:['Charminar','PRIVATE PLACE']},{stop:'PRIVATE HOME',attractions:['Borra Caves']},{stop:'Munnar',attractions:['Mattupetty Dam']}]} as PlanInput
test('private summary defaults blank; selected details are canonical known names, never dates, private strings or IDs',()=>{
 assert.equal(draftShareSummary(privatePlan,emptyDraftShare).text,'')
 const result=draftShareSummary(privatePlan,{route:true,days:true,activities:true,services:true})
 for(const value of ['Hyderabad > Munnar','Day 1: Hyderabad - Charminar','Day 3: Munnar - Mattupetty Dam','3 days','Accommodation, Experiences'])assert.ok(result.text.includes(value),value)
 for(const value of ['PRIVATE','2027-05-03','TOKEN','Borra Caves'])assert.ok(!result.text.includes(value),value)
 assert.equal(result.omitted,4)
 assert.equal(draftShareSummary({...privatePlan,slug:'coffee-walk'},{...emptyDraftShare,route:true}).text,'')
})
test('shortlist includes selected current public package names and clean links only; no unselected rows or private URL',()=>{
 const rows=[{slug:'coffee-walk',title:'Araku',saved_at:'PRIVATE'},{slug:'lake-cruise',title:'Alappuzha'},{slug:'../private',title:'PRIVATE'}]
 assert.equal(shortlistCopy(rows,[],'http://127.0.0.1:3100'),'')
 const text=shortlistCopy(rows,['coffee-walk','../private'],'http://127.0.0.1:3100')
 assert.ok(text.includes('http://127.0.0.1:3100/packages/coffee-walk'))
 assert.ok(text.includes('local preview'))
 assert.ok(!text.includes('PRIVATE')&&!text.includes('lake-cruise'))
 for(const value of ['https://me:pass@example.com','https://example.com/private','https://example.com/?token=SECRET','javascript:alert(1)'])assert.equal(shareOrigin(value),null)
})
