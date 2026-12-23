import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { app } from './app.js'
import { pool } from './db.js'
import { listing } from './modules/catalog.js'
import type { Tour, CatalogPage } from '../../../contracts/catalog.js'

test('catalogue validates before query construction', () => {
  for (const invalid of [{page:'0'},{limit:'25'},{budget:'-1'},{days:'1.2'},
    {q:['a','b']},{q:'x'.repeat(101)},{sort:'price; DROP TABLE users'},
    {region:'Unknown'},{status:'draft'},{is_public:'false'}]) {
    assert.equal(listing(invalid),undefined)
  }
  const sql = listing({q:"x' OR 1=1 --",sort:'high',page:'2',limit:'3',days:'3',budget:'9800'})
  assert.ok(sql)
  assert.ok(!sql.text.includes("x'"))
  assert.deepEqual(sql.values,['',3,9800,["x'",'OR','1=1','--'],3,3,''])
  assert.match(sql.text,/ORDER BY price DESC,slug/)
  assert.match(sql.text,/FROM public_catalog/)
})

test('read-only catalogue HTTP boundary',async t => {
  const server = app.listen(0,'127.0.0.1')
  t.after(async () => { server.close(); await pool?.end() })
  await once(server,'listening')
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const base = 'http://127.0.0.1:' + address.port + '/packages'
  for (const invalid of ['?days=foo','?sort=__proto__','?q=a&q=b','?limit=1000','?status=draft']) {
    assert.equal((await fetch(base+invalid)).status,400)
  }
  assert.equal((await fetch(base+'/bad%20slug')).status,404)
  assert.equal((await fetch(base,{method:'POST'})).status,404)
  const places = base.replace('/packages','/destinations')
  for (const suffix of ['?limit=25','?page=0','?page=1&page=2','?private=true','/araku?draft=true'])
    assert.equal((await fetch(places+suffix)).status,400)
  assert.equal((await fetch(places+'/bad%20slug')).status,404)
  assert.equal((await fetch(base+'?destination=bad%20slug')).status,400)
  assert.equal((await fetch(places,{method:'POST'})).status,404)
  if (!pool) assert.equal((await fetch(places)).status,503)
  if (!pool) assert.equal((await fetch(base)).status,503)

  await t.test('seeded PostgreSQL public view and restricted runtime',{skip:process.env.RUN_DB_TESTS!=='1'},async () => {
    assert.ok(pool)
    const grants = await pool.query(`SELECT has_table_privilege('public_catalog','SELECT') AS visible,
      has_table_privilege('public_catalog','INSERT,UPDATE,DELETE') AS writable,
      has_table_privilege('catalog_packages','SELECT,INSERT,UPDATE,DELETE') AS raw`)
    assert.deepEqual(grants.rows[0],{visible:true,writable:false,raw:false})
    async function read(query:string):Promise<CatalogPage> {
      const response = await fetch(base+query)
      assert.equal(response.status,200)
      return response.json()
    }
    const all = await read('')
    assert.equal(all.total,6)
    const index = await (await fetch(places)).json()
    assert.equal(index.items.length,3)
    for (const item of index.items) {
      const matching = all.items.filter(t=>t.destination===item.slug)
      assert.equal(item.packages,matching.length)
      assert.equal(item.minimum,Math.min(...matching.map(t=>t.price)))
      assert.deepEqual(await (await fetch(places+'/'+item.slug)).json(),item)
      assert.deepEqual((await read('?destination='+item.slug)).items,matching)
    }
    assert.equal((await fetch(places+'/unknown-destination')).status,404)
    assert.deepEqual(await (await fetch(places+'?page=2')).json(),{items:[],more:false})
    assert.deepEqual(await (await fetch(places+'?limit=1')).json(),{items:index.items.slice(0,1),more:true})
    assert.equal((await read('?destination=araku&budget=9800')).total,1)
    assert.equal((await read('?destination=araku&q=Kerala')).total,0)
    assert.ok(all.items.every(tour => tour.demo && tour.currency==='INR'))
    assert.deepEqual((await read('?sort=low&limit=2&page=2')).items.map(t=>t.price),[8900,9800])
    assert.deepEqual((await read('?q=Araku&region=Andhra%20Pradesh&days=3&budget=9800')).items.map(t=>t.slug),['coffee-walk'])
    assert.deepEqual((await read('?sort=long')).items.map(t=>t.days),[4,3,3,3,2,2])
    assert.equal((await read('?q='+encodeURIComponent("' OR 1=1 --"))).total,0)
    assert.equal((await read('?page=2')).total,6)
    assert.equal((await fetch(base+'/unlisted-tour')).status,404)
    const response = await fetch(base+'/lake-cruise')
    assert.equal(response.status,200)
    const detail:Tour = await response.json()
    assert.equal(detail.price,8500)
    assert.equal(detail.pickup,'Alappuzha')
    assert.deepEqual(detail,all.items[0])
  })
})
