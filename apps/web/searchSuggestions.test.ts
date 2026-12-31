import test from 'node:test'
import assert from 'node:assert/strict'
import {searchSuggestions} from './src/features/searchSuggestions'
import {PUBLIC_SEARCH_TERMS,canonicalRecentSearch} from './src/features/recentTravel'
import {parsePackageSearch} from './src/features/packageSearch'

test('conservative typo suggestions use only known public catalogue terms and handle transposition',()=>{
 assert.ok(searchSuggestions('Arkau').includes('Araku'))
 assert.ok(searchSuggestions('Borra Cavs').includes('Borra Caves'))
 assert.ok(searchSuggestions('Munarr').includes('Munnar'))
 for(const suggestion of searchSuggestions('Gokarnaa'))assert.ok(PUBLIC_SEARCH_TERMS.includes(suggestion))
 assert.ok(searchSuggestions('Gokarnaa').length<=3)
})
test('exact public matches, short or unrelated phrases, and sensitive-looking queries do not suggest',()=>{
 for(const query of ['Araku','  borra caves  ','abc','private home address','sai@example.com','12345678','flat 3','https://example.com','random phrase unrelated'])assert.deepEqual(searchSuggestions(query),[],query)
 assert.equal(canonicalRecentSearch(parsePackageSearch(new URLSearchParams('q=Arkau'))),null)
})
