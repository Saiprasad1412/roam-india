import { randomBytes, randomUUID } from 'node:crypto'
import { request } from 'node:http'

const flag = '--create-synthetic-fixtures'
if (process.argv.length !== 3 || process.argv[2] !== flag) {
  console.log('No requests made. Read docs/CUSTOMER_JOURNEY.md before using '+flag)
  process.exit(process.argv.length === 2 ? 0 : 2)
}

const origin = 'http://127.0.0.1:3100'
const uuid = value => typeof value==='string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(value)
let stage = 'preflight'
let interrupted = false
let cleaning = false
let budget = 75
let status
function check(ok) { if (!ok) throw Error() }
function step(label) {
  stage = label
  status = undefined
  console.log(label)
}
for (const signal of ['SIGINT','SIGTERM']) process.on(signal,()=>{
  interrupted = true
  process.exitCode = 1
})

// Direct socket to loopback. Never follow redirects or read ambient credentials.
async function api(client, path, body, expected=200) {
  status = undefined
  check((cleaning || !interrupted) && --budget>=0)
  check(/^(packages|departures\/[a-z0-9-]+|auth\/(payment-config|register|login|logout|me|wishlist|trips|bookings|holds|payments|notifications|support)(\?(id|booking|draft)=[a-f0-9-]{36})?)$/.test(path))
  const headers = {Origin:origin, Accept:'application/json'}
  if (client?.cookie) headers.Cookie = client.cookie
  if (body) Object.assign(headers,{'Content-Type':'application/json','X-Travel-Request':'1'})
  const {res,text} = await new Promise((resolve,reject)=>{
    const req = request({hostname:'127.0.0.1',port:3100,agent:false,path:'/api/'+path,
      method:body?'POST':'GET',headers,signal:AbortSignal.timeout(15000)}, res=>{
      let text = ''
      res.setEncoding('utf8')
      res.on('data',chunk=>{
        text += chunk
        if (text.length>500000) req.destroy(Error())
      })
      res.on('error',reject)
      res.on('end',()=>resolve({res,text}))
    })
    req.on('error',reject)
    req.end(body ? JSON.stringify(body) : undefined)
  })
  status = res.statusCode
  check(status===expected)
  if (path==='auth/login' || path==='auth/register') {
    const cookies = res.headers['set-cookie'] ?? []
    check(cookies.length===1 && /^travel_local_sid=[a-f0-9]{64};/.test(cookies[0]) && /; HttpOnly/i.test(cookies[0]))
    client.cookie = cookies[0].split(';')[0]
  }
  if (status===200) return JSON.parse(text)
}

const a = {}, b = {}
const auth = (client,path,body,expected)=>api(client,'auth/'+path,body,expected)
const get = path=>auth(a,path)
async function logout(client) {
  if (!client.cookie) return
  await auth(client,'logout',{},204)
  await auth(client,'me',undefined,401)
  client.cookie = undefined
}
async function customer(client,label) {
  step('Register and sign in synthetic customer '+label)
  const credentials = {email:'synthetic-'+randomUUID()+'@example.invalid',password:randomBytes(32).toString('hex')}
  await auth(client,'register',{...credentials,name:'Synthetic journey '+label},204)
  await logout(client)
  await auth(client,'login',credentials,204)
  check((await auth(client,'me')).email===credentials.email)
}
async function disabled() {
  const config = await get('payment-config')
  check(config.enabled===false && config.mode==='test')
}
const seats = 2
let booking, hold, attemptedHold=false, attemptedBooking=false
async function journey() {
  await disabled()
  await auth(a,'me',undefined,401)
  step('Browse published demo packages and departures')
  const {items} = await api(null,'packages')
  const tour = items.find(t=>t.slug==='lake-cruise')
  check(tour?.demo===true && tour.currency==='INR' && Number.isSafeInteger(tour.price) && tour.price>0)
  const total = tour.price*seats
  const departures = await api(null,'departures/lake-cruise')
  const trip = departures.find(d=>d.demo===true && d.slug===tour.slug && d.remaining>=seats &&
    d.date>new Date(Date.now()+330*60000).toISOString().slice(0,10))
  check(uuid(trip?.id))
  await customer(a,'Alpha')
  await customer(b,'Beta')
  step('Wishlist and priced trip draft')
  await auth(a,'wishlist',{slug:tour.slug,saved:true})
  check((await get('wishlist')).some(t=>t.slug===tour.slug))
  const plan = {slug:tour.slug,destination:tour.place,date:trip.date,travelers:seats,
    stay:'Flexible',meals:'Flexible',transport:'Flexible',notes:'Synthetic local journey fixture'}
  const [draft] = await auth(a,'trips',{action:'create',plan})
  check(uuid(draft.id) && draft.estimate===total && draft.price===tour.price)
  const [preview] = await get('bookings?draft='+draft.id)
  check(preview.total===total && preview.currency==='INR' && preview.date===trip.date && preview.travelers===seats)
  await disabled()
  step('Create matching demo hold')
  check((await get('holds')).length===0 && (await get('bookings')).length===0)
  attemptedHold = true
  const [held] = await auth(a,'holds',{action:'create',id:trip.id,seats,key:randomUUID()})
  check(uuid(held.id))
  hold = held.id
  check(held.status==='active' && held.seats===seats && held.date===trip.date && held.demo===true)
  step('Create and replay demo booking')
  const create = {action:'create',draft:draft.id,revision:preview.revision,key:randomUUID()}
  attemptedBooking = true
  const [record] = await auth(a,'bookings',create)
  check(uuid(record.id))
  booking = record.id
  check(record.total===total && record.currency==='INR' && record.status==='simulated')
  check((await auth(a,'bookings',create))[0].id===booking)
  const history = await get('bookings')
  check(history.length===1 && history[0].id===booking)
  step('Bind hold without creating a payment order')
  const binding = 'holds?booking='+booking
  check((await get(binding))[0].choices.some(h=>h.id===hold))
  await auth(a,'holds',{action:'bind',booking,hold})
  const [{bound}] = await get(binding)
  check(bound.active===true && bound.allocated===false)
  check((await get('payments?booking='+booking)).records.length===0)
  const inbox = await get('notifications')
  check(inbox.unread>=2 && inbox.items.some(n=>n.kind==='booking_created' && n.booking===booking) &&
    inbox.items.some(n=>n.kind==='hold_created'))
  step('Create and close synthetic support case')
  const [ticket] = await auth(a,'support',{action:'create',category:'Demo booking',booking,
    subject:'Synthetic local journey',message:'Fictional smoke check only. No action requested.'})
  check(uuid(ticket.id) && ticket.booking_id===booking)
  check((await auth(a,'support',{action:'close',id:ticket.id}))[0].status==='closed')
  step('Verify other customer isolation')
  for (const path of ['bookings?id='+booking,'trips?id='+draft.id,'support?id='+ticket.id,binding])
    await auth(b,path,undefined,404)
  await auth(b,'holds',{action:'release',id:hold},404)
  await auth(b,'bookings',{action:'cancel',id:booking},404)
  for (const path of ['wishlist','holds','bookings']) check((await auth(b,path)).length===0)
  check((await auth(b,'notifications')).items.length===0)
  check((await get('holds'))[0].status==='active' && (await get('bookings'))[0].status==='simulated')
}

// Only recover a missing response from the verified, initially empty fixture account.
async function finish(path,id,action,final) {
  if (!id) {
    const rows = await get(path)
    if (!rows.length) return
    check(rows.length===1 && uuid(rows[0].id))
    id = rows[0].id
  }
  await auth(a,path,{action,id})
  check((await get(path)).some(row=>row.id===id && row.status===final))
}
function fail() {
  process.exitCode = 1
  console.error('Failed at '+stage+(status?' (HTTP '+status+')':''))
}
async function cleanup(label,fn) {
  step(label)
  try { await fn() } catch {
    status = undefined
    try { await fn() } catch { fail() }
  }
}
try {
  await journey()
} catch {
  fail()
} finally {
  cleaning = true
  if (attemptedBooking) await cleanup('Cancel demo booking',()=>finish('bookings',booking,'cancel','simulated_cancelled'))
  if (attemptedHold) await cleanup('Release demo hold',()=>finish('holds',hold,'release','released'))
  if (!process.exitCode) {
    step('Check cancellation and release notices')
    try {
      const {items} = await get('notifications')
      check(items.some(n=>n.kind==='booking_cancelled' && n.booking===booking) && items.some(n=>n.kind==='hold_released'))
    } catch { fail() }
  }
  await cleanup('Sign out Alpha',()=>logout(a))
  await cleanup('Sign out Beta',()=>logout(b))
}
if (!process.exitCode) console.log('Synthetic proxy journey passed. Fixture records retained.')
