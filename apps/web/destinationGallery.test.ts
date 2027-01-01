import test from 'node:test'
import assert from 'node:assert/strict'
import {destinationGalleryPhotos,nextGalleryPhoto} from './src/features/destinationGalleryData'
import {destinationGuides} from './src/features/destinationGuide'
import {existsSync} from 'node:fs'
import {join} from 'node:path'
test('all galleries dedupe authorized local guide assets with explicit neighboring context',()=>{
 const counts:Record<string,number>={alappuzha:2,araku:1,hyderabad:1,warangal:1,gokarna:3,mysuru:2,vizag:2,munnar:3,madurai:2,rameswaram:2}
 for(const [slug,count] of Object.entries(counts)){
  const photos=destinationGalleryPhotos(slug),guide=destinationGuides[slug]
  assert.equal(photos.length,count)
  assert.equal(new Set(photos.map(p=>p.key)).size,count)
  assert.equal(photos[0].key,guide.image)
  assert(photos.every(p=>p.caption&&p.context&&existsSync(new URL('./public/images/'+p.key+'.webp',import.meta.url))))
  assert(photos.every(p=>p.key===guide.image||guide.highlights.some(h=>h.image===p.key)))
 }
 assert.match(destinationGalleryPhotos('mysuru')[1].context,/Coorg/)
 assert.match(destinationGalleryPhotos('madurai')[1].context,/Kodaikanal/)
 assert.match(destinationGalleryPhotos('vizag')[1].context,/inland/)
 assert.deepEqual(destinationGalleryPhotos('unknown'),[])
})
test('previous/next wraps deterministically',()=>{
 assert.equal(nextGalleryPhoto(0,-1,3),2)
 assert.equal(nextGalleryPhoto(2,1,3),0)
 assert.equal(nextGalleryPhoto(0,1,1),0)
 assert.equal(nextGalleryPhoto(0,1,0),0)
})
