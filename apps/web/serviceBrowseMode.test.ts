import test from 'node:test'
import assert from 'node:assert/strict'
import {showServiceResults} from './src/features/serviceBrowseMode'
test('service landing is chooser; explicit searches, city links, category and pagination retain results',()=>{
 assert.equal(showServiceResults(undefined,new URLSearchParams()),false)
 assert.equal(showServiceResults(undefined,new URLSearchParams('budget=1000')),false)
 for(const query of ['q=stay','destination=araku','page=1','page=2'])assert.equal(showServiceResults(undefined,new URLSearchParams(query)),true)
 for(const kind of ['hotels','restaurants','transport','guides'] as const)assert.equal(showServiceResults(kind,new URLSearchParams()),true)
})
