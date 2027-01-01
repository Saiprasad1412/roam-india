import {writeFile} from 'node:fs/promises'
import {performance} from 'node:perf_hooks'
const base=process.argv[2]||'http://127.0.0.1:3100'
if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(base))throw Error('Use local preview only')
const output=process.argv[3]
const api=async(path)=>{const start=performance.now();const res=await fetch(base+path);const body=await res.text();return {status:res.status,bytes:Buffer.byteLength(body),ms:Math.round(performance.now()-start),data:JSON.parse(body)}}
const packages=await api('/api/packages?limit=24')
const places=await api('/api/destinations?limit=24')
const services=await api('/api/services?limit=24')
const groupDetails=process.argv.includes('--group-details')?(await api('/api/group-departures')).data.map(g=>'/group-departures/'+g.id):[]
const fixed=['/','/destinations','/packages','/group-departures','/services','/hotels','/restaurants','/transport','/guides','/planner','/emi','/login','/register','/account','/account/security','/wishlist','/trips','/customize','/checkout','/holds','/bookings','/payments','/reviews','/support','/notifications','/become-partner','/photo-credits','/workspace','/workspace/login','/workspace/admin','/workspace/partner','/workspace/finance','/workspace/marketing','/workspace/ops','/workspace/support','/workspace/admin/catalog','/workspace/admin/partner-applications','/workspace/partner/packages','/workspace/finance/demo-report','/workspace/finance/test-reviews','/workspace/marketing/demo-campaigns','/workspace/ops/demo-fulfilment','/workspace/support/demo-cases','/workspace/support/reviews']
const shellPages=process.argv.includes('--group-details')?['/help','/privacy','/terms']:[]
const checklist=process.argv.includes('--checklist')?['/about','/account/privacy','/cost-calculator','/robots.txt','/sitemap.xml',...packages.data.items.map(t=>'/packages/'+t.slug+'/itinerary')]:[]
const paths=[...new Set([...fixed,...shellPages,...checklist,...packages.data.items.map(t=>'/packages/'+t.slug),...places.data.items.map(t=>'/destinations/'+t.slug),...services.data.items.map(t=>'/services/'+t.slug),...groupDetails])]
function assets(html){return [...new Set([...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css)(?:\?[^"]*)?)"/g)].map(m=>m[1]).filter(x=>x.startsWith('/_next/static/')))]}
const assetSizes=new Map()
async function route(path){const start=performance.now();const res=await fetch(base+path,{redirect:'manual'});const html=await res.text();const ms=Math.round(performance.now()-start);return {path,status:res.status,location:res.headers.get('location'),htmlBytes:Buffer.byteLength(html),ms,assets:assets(html)}}
const warm=[]
for(const path of paths){await route(path);warm.push(await route(path))}
for(const row of warm)for(const asset of row.assets)if(!assetSizes.has(asset)){
 const res=await fetch(base+asset);const data=await res.arrayBuffer();assetSizes.set(asset,{bytes:data.byteLength,status:res.status})
}
const measured=warm.map(({assets,...row})=>({...row,jsBytes:assets.filter(x=>/\.js(?:\?|$)/.test(x)).reduce((sum,x)=>sum+assetSizes.get(x).bytes,0),cssBytes:assets.filter(x=>/\.css(?:\?|$)/.test(x)).reduce((sum,x)=>sum+assetSizes.get(x).bytes,0),assetCount:assets.length}))
const apis={}
for(const path of ['/api/packages?limit=24','/api/packages?limit=6','/api/packages?region=Andhra%20Pradesh&limit=24','/api/packages?destination=araku&limit=24','/api/destinations?limit=24','/api/group-departures','/api/packages/coffee-walk','/api/packages?limit=24&view=cards','/api/packages?limit=6&view=cards','/api/packages?region=Andhra%20Pradesh&limit=24&view=compare','/api/packages?destination=araku&limit=24&view=cards']){const res=await fetch(base+path);const data=await res.arrayBuffer();apis[path]={status:res.status,bytes:data.byteLength}}
const ok=measured.filter(row=>row.status===200||[307,308].includes(row.status)&&row.location?.includes('/workspace/login'))
const durations=measured.map(x=>x.ms).sort((a,b)=>a-b)
const result={base,checked:measured.length,expected:ok.length,bad:measured.filter(x=>!ok.includes(x)),warmMedianMs:durations[Math.floor(durations.length/2)],warmP90Ms:durations[Math.floor(durations.length*.9)],uniqueAssets:assetSizes.size,failedAssets:[...assetSizes].filter(([,v])=>v.status!==200).map(([k,v])=>({path:k,status:v.status})),apis,routes:measured}
if(output)await writeFile(output,JSON.stringify(result,null,2))
console.log(JSON.stringify({...result,routes:undefined},null,2))
if(ok.length!==measured.length||result.failedAssets.length)process.exitCode=1