import {spawn} from 'node:child_process'
import {setTimeout as delay} from 'node:timers/promises'
if(process.env.ROAM_HOSTED_DEMO!=='1'||!/^https:\/\/[a-z0-9-]+\.onrender\.com$/.test(process.env.RENDER_EXTERNAL_URL||process.env.WEB_ORIGIN||'')) throw new Error('Hosted demo mode requires the Render HTTPS origin')
const webPort=Number(process.env.PORT||10000)
if(!Number.isInteger(webPort)||webPort<1024||webPort>65535||webPort===4000) throw new Error('Invalid public port')
const children=[]
let closing=false
function stop(code=0){if(closing)return;closing=true;for(const c of children)c.kill('SIGTERM');setTimeout(()=>process.exit(code),1500).unref()}
process.on('SIGTERM',()=>stop());process.on('SIGINT',()=>stop())
function start(args,env,cwd){const child=spawn(process.execPath,args,{cwd,env,stdio:'inherit'});children.push(child);child.on('exit',code=>stop(code||1));child.on('error',()=>stop(1));return child}
start(['dist/index.js'],{...process.env,PORT:'4000'},new URL('../apps/api/',import.meta.url))
let ready=false
for(let i=0;i<60&&!closing;i++){try{ready=(await fetch('http://127.0.0.1:4000/ready',{signal:AbortSignal.timeout(5000)})).ok}catch{}if(ready)break;await delay(1000)}
if(!ready){console.error('Hosted database or service readiness failed');stop(1)}else start(['../../node_modules/next/dist/bin/next','start','--hostname','0.0.0.0','--port',String(webPort)],{...process.env,PORT:String(webPort)},new URL('../apps/web/',import.meta.url))
