import test from 'node:test'
import assert from 'node:assert/strict'
import {parseCollections,canAddCollectionItem,validCollectionTitle,collectionPublicOptions} from './src/features/collectionsModel'
import {customerReturn} from './src/lib/customerNavigation'
const id='deadbeef-0000-4000-8000-0123456789ab'
const base={id,title:'Trip ideas',archived:false,itemCount:1}
const item={id,kind:'package' as const,value:'coffee-walk',label:'Araku',available:true}
test('only owner report summary and public item fields projected; invalid data rejected',()=>{
 const value={collections:[base],collection:{...base,items:[{...item,private_note:'SECRET'}]},user_email:'SECRET'}
 const report=parseCollections({report:value})!
 assert.ok(report)
 assert.equal(report.collection?.items[0].value,'coffee-walk')
 assert.ok(!JSON.stringify(report).includes('SECRET'))
 assert.equal(parseCollections({collections:[base],collection:{...base,items:[{...item,value:'../private'}]}}),null)
 assert.equal(parseCollections({collections:Array(13).fill(base),collection:null}),null)
})
test('only actual published nonduplicate choices can be added to active nonfull collection',()=>{
 const collection={...base,items:[item]}
 const choices=collectionPublicOptions({items:[{slug:'coffee-walk',title:'Araku'},{slug:'lake-cruise',title:'Lake'},{slug:'../private',title:'SECRET'}]},'package')
 assert.equal(choices.length,2)
 assert.equal(canAddCollectionItem(collection,'package','lake-cruise',choices),true)
 assert.equal(canAddCollectionItem(collection,'package','coffee-walk',choices),false)
 assert.equal(canAddCollectionItem(collection,'package','other',choices),false)
 assert.equal(canAddCollectionItem({...collection,archived:true},'package','lake-cruise',choices),false)
 assert.equal(canAddCollectionItem({...collection,itemCount:24},'package','lake-cruise',choices),false)
 assert.equal(validCollectionTitle('x'.repeat(60)),true);assert.equal(validCollectionTitle('x'.repeat(61)),false)
 assert.equal(customerReturn('?returnTo=%2Fcollections'),'/collections')
 assert.equal(customerReturn('?returnTo=%2Fcollections%3Fid%3D'+id),'/account')
})
