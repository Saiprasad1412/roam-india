import { get, Agent } from 'node:http'
import { performance } from 'node:perf_hooks'
import { setTimeout as pause } from 'node:timers/promises'
import assert from 'node:assert/strict'

const paths = ['/health','/packages?q=Araku&sort=low','/destinations','/services?type=hotels&destination=araku','/departures/lake-cruise']
const args = process.argv.slice(2)
const percentile = (sorted,p)=>sorted[Math.ceil(sorted.length*p)-1]
function capped(value,max) {
  if (!/^[1-9]\d?$/.test(value) || Number(value)>max) throw Error('Expected rounds 1–12 and concurrency 1–2')
  return Number(value)
}
if (args.length===1 && args[0]==='--self-test') {
  assert.equal(percentile([1,2,3,4],0.5),2)
  assert.equal(percentile([1,2,3,4],0.95),4)
  for (const value of ['0','13','1.5','http://example.invalid']) assert.throws(()=>capped(value,12))
  assert.throws(()=>capped('3',2))
  console.log('Percentile and argument checks passed')
  process.exit(0)
}
if (args.length>2) throw Error('Usage: node scripts/benchmark.mjs [rounds] [concurrency]')
const rounds=capped(args[0]??'5',12)
const concurrency=capped(args[1]??'1',2)
const agent=new Agent({keepAlive:true,maxSockets:concurrency})
const samples=[]
function sample(path) {
  const start=performance.now()
  return new Promise(resolve=>{
    let done=false
    function finish(status) {
      if (done) return
      done=true
      samples.push({path,status,ms:performance.now()-start})
      if (status!==200) process.exitCode=1
      resolve()
    }
    // Native HTTP, literal loopback, no redirects, cookies, API tokens or user-supplied paths.
    const req=get({agent,host:'127.0.0.1',port:4000,path,signal:AbortSignal.timeout(3000)},res=>{
      let bytes=0
      res.on('data',chunk=>{
        bytes+=chunk.length
        if (bytes>262144) {finish('oversize');res.destroy()}
      })
      res.on('error',()=>finish('interrupted'))
      res.on('end',()=>finish(res.statusCode))
    })
    req.on('error',err=>finish(err.name==='AbortError'?'timeout':'network'))
  })
}
const jobs=Array.from({length:rounds},()=>paths).flat()
async function worker(){
  while(jobs.length){
    await sample(jobs.shift())
    if(jobs.length) await pause(250)
  }
}
try { await Promise.all(Array.from({length:concurrency},worker)) }
finally { agent.destroy() }
for(const path of [...paths,'all']){
  const rows=samples.filter(s=>path==='all'||s.path===path)
  const times=rows.map(s=>s.ms).sort((a,b)=>a-b)
  const counts={}
  for(const {status} of rows) counts[status]=(counts[status]??0)+1
  console.log(JSON.stringify({path,rounds,concurrency,n:rows.length,
    p50_ms:+percentile(times,.5).toFixed(2),p95_ms:+percentile(times,.95).toFixed(2),counts}))
}
