import {privateCollections} from './modules/privateCollections.js'
import {planningCircle} from './modules/planningCircle.js'
import {groupWaitlist} from './modules/groupWaitlist.js'
import { accountSummary } from './modules/accountSummary.js'
import { paymentHistory } from './modules/paymentHistory.js'
import { planTrips } from './modules/planner.js'
import { privateReviews } from './modules/privateReviews.js'
import { accountSecurity } from './modules/accountSecurity.js'
import { inbox } from './modules/inbox.js'
import { testReview } from './modules/testReview.js'
import { adminCatalog } from './modules/adminCatalog.js'
import { holds, departures, groupDepartures, groupDepartureDetail, groupReservations } from './modules/holds.js'
import { provider as testGateway, prepare, capture } from './modules/payments.js'
import { services } from './modules/services.js'
import { campaigns } from './modules/campaigns.js'
import { cases } from './modules/cases.js'
import { fulfilment } from './modules/fulfilment.js'
import { financeReport } from './modules/finance.js'
import { proposals } from './modules/proposals.js'
import { reviewQueue } from './modules/reviews.js'
import { partnerApplication } from './modules/partner.js'
import { capabilities, isWorkspaceRole, workspaceAccess } from './modules/workspace.js'
import { support } from './modules/support.js'
import { bookings } from './modules/bookings.js'
import {isPackageCheckout,packageCheckout} from './modules/packageCheckout.js'
import { trips } from './modules/trips.js'
import { wishlist } from './modules/wishlist.js'
import { catalog, destinations } from './modules/catalog.js'
import type { Request } from 'express'
import type { PoolClient } from 'pg'
import { flow, google, lifetime, resolveCustomer } from './modules/google.js'
import express, { type ErrorRequestHandler } from 'express'
import { randomBytes, randomUUID } from 'node:crypto'
import { pool, transaction } from './db.js'
import { access, credentials, digest, hashPassword, limiter, validName, verifyPassword } from './modules/security.js'

export const app = express()
app.disable('x-powered-by')
app.enable('strict routing')
app.enable('case sensitive routing')
const hosted = process.env.ROAM_HOSTED_DEMO==='1'
const origin = hosted ? process.env.RENDER_EXTERNAL_URL || process.env.WEB_ORIGIN || '' : process.env.WEB_ORIGIN || 'http://localhost:3000'
if (hosted ? !/^https:\/\/[a-z0-9-]+\.onrender\.com$/.test(origin) : !/^https?:\/\/(localhost|127\.0\.0\.1):\d{1,5}$/.test(origin)) throw new Error('Unexpected web origin')
// Explicit opt-in isolated loopback browser review; hosted deployment never accepts this origin.
const reviewOrigin = !hosted && process.env.ROAM_LOCAL_REVIEW_ORIGIN === 'http://localhost:3102' ? 'http://localhost:3102' : undefined
const secure = origin.startsWith('https:')
const cookie = secure ? '__Host-travel_sid' : 'travel_local_sid'
const options = { httpOnly: true, secure, sameSite: 'lax' as const, path: '/' }
const allowed = limiter()
const webhooks = limiter(60)
const checkout = limiter(30)
const circleQuota=limiter(60)
const collectionQuota=limiter(90)
const discovery = limiter(300)
const ttl = 8 * 3600
const tokenPattern = new RegExp('(?:^|; *)' + cookie + '=([a-f0-9]{64})(?:;|$)')

// Loopback BFF only. Forwarded IP headers never control quotas.
app.use((req,res,next)=>{
  res.set({
    'X-Content-Type-Options':'nosniff',
    'X-Frame-Options':'DENY',
    'Referrer-Policy':'no-referrer',
    'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
    'Cache-Control':'no-store',
  })
  if (Buffer.byteLength(req.originalUrl)>4096) {res.sendStatus(414);return}
  const query = req.originalUrl.split('?').slice(1).join('?')
  if (query.split('&').length>32 || /%(?![a-f0-9]{2})|%00/i.test(query)) {res.sendStatus(400);return}
  next()
})
app.use(['/packages','/departures','/group-departures','/destinations','/services'],(_req,res,next)=>{
  if (!discovery()) {res.set('Retry-After','60').sendStatus(429);return}
  next()
})

app.get('/departures/:slug',departures)
app.get('/group-departures',groupDepartures)
app.get('/group-departures/:id',groupDepartureDetail)
app.get('/planner',planTrips)
app.use('/packages',catalog)
app.use('/destinations',destinations)
app.use('/services',services)
app.get('/health', (_, res) => { res.json({status:'ok'}) })
app.get('/ready', async (_, res) => {
  if (!pool) { res.sendStatus(503); return }
  const result = await pool.query("SELECT 1 FROM schema_versions WHERE name='039_waitlist_inbox.sql'")
  res.sendStatus(result.rowCount ? 200 : 503)
})

app.post('/webhooks/razorpay-test',(req,res,next)=>{
  if (!webhooks()) {res.set('Retry-After','60').sendStatus(429);return}
  if (req.originalUrl.includes('?')) {res.sendStatus(400);return}
  next()
},express.raw({type:'application/json',limit:'128kb',inflate:false}),async(req,res)=>{
  if (!testGateway) { res.sendStatus(503); return }
  const event = testGateway.event(req.body,req.get('x-razorpay-signature'))
  const id = req.get('x-razorpay-event-id')
  if (event===undefined || !id || !/^[a-zA-Z0-9_-]{1,128}$/.test(id)) { res.sendStatus(400); return }
  if (!event) { res.sendStatus(204); return }
  const amount = await testGateway.captured(event.order,event.payment)
  if (!amount) { res.sendStatus(503); return }
  const state = await capture(event.order,event.payment,amount,id)
  res.sendStatus(['captured','review','duplicate'].includes(state)?204:503)
})

const defaultAuthJson=express.json({limit:'4kb',inflate:false})
const bookingAuthJson=express.json({limit:'12kb',inflate:false}) // up to twelve Unicode names and bounded contact fields
app.use('/auth', (req, res, next) => {
  const names = (req.headers.cookie ?? '').split(';').map(pair=>pair.trim().split('=')[0])
  if ([cookie,'travel_google_state'].some(name=>names.filter(n=>n===name).length>1)) {
    res.sendStatus(400);return
  }
  if (req.method !== 'GET' && ((!req.get('origin') || (req.get('origin') !== origin && req.get('origin') !== reviewOrigin)) || !req.is('application/json') ||
      req.get('x-travel-request') !== '1')) {
    res.sendStatus(403)
    return
  }
  if (req.path==='/test-payment' && req.originalUrl.includes('?')) {res.sendStatus(400);return}
  next()
}, (req,res,next)=>(req.path==='/bookings'?bookingAuthJson:defaultAuthJson)(req,res,next), (req,res,next)=>{
  if (req.method!=='GET' && (!req.body || typeof req.body!=='object' || Array.isArray(req.body))) {
    res.sendStatus(400);return
  }
  next()
})

app.get('/auth/payment-config',(_,res)=>{res.json({enabled:!!testGateway,mode:'test'})})

async function issue(db: PoolClient, req: Request, id:string, token:string, action:string) {
  const old = tokenPattern.exec(req.headers.cookie || '')?.[1]
  if (old) await db.query('UPDATE sessions SET revoked_at=now() WHERE token_hash=$1', [digest(old)])
  await db.query("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES ($1,$2,now()+$3 * interval '1 second')",
    [digest(token),id,ttl])
  await db.query('INSERT INTO audit_events(actor_id,action) VALUES ($1,$2)', [id,action])
}

const provider = google(process.env.GOOGLE_CLIENT_ID,process.env.GOOGLE_CLIENT_SECRET,origin,{hosted,enabled:process.env.ROAM_GOOGLE_ENABLED==='1'})
const attempts = provider && flow(provider)
const googleLimit = limiter()
const bindingCookie = 'travel_google_state'

app.get('/auth/google/status', (_,res) => { res.json({enabled:!!attempts && !!pool}) })

app.post('/auth/google/start', (req,res) => {
  if (!attempts || !pool) { res.sendStatus(503); return }
  if (!googleLimit()) { res.sendStatus(429); return }
  if(Object.keys(req.body).some(key=>key!=='returnTo')||(req.body.returnTo!==undefined&&typeof req.body.returnTo!=='string')){res.sendStatus(400);return}
  const attempt = attempts.start(req.body.returnTo)
  if (!attempt) { res.sendStatus(429); return }
  res.cookie(bindingCookie,attempt.binding,{...options,maxAge:lifetime})
  res.json({url:attempt.url})
})

app.get('/auth/google/callback', async (req,res) => {
  res.set('Referrer-Policy','no-referrer')
  if (!attempts || !pool) { res.sendStatus(503); return }
  const failed = origin + '/login?google=failed'
  const binding = /(?:^|; *)travel_google_state=([\w-]{43})(?:;|$)/.exec(req.headers.cookie || '')?.[1]
  try {
    const identity = await attempts.finish(req.query,binding)
    if (!identity) { res.redirect(303,failed); return }
    res.clearCookie(bindingCookie,options)
    const token = randomBytes(32).toString('hex')
    const id = await transaction(async db => {
      const customer = await resolveCustomer(identity,{
        async bySubject(subject) {
          return (await db.query('SELECT id,role,disabled_at FROM users WHERE google_subject=$1 FOR SHARE',[subject])).rows[0]
        },
        async create({subject,email,name}) {
          const inserted = await db.query(
            'INSERT INTO users(id,google_subject,email,display_name) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING id',
            [randomUUID(),subject,email,name])
          return inserted.rows[0]?.id
        },
      })
      if (customer) await issue(db,req,customer,token,'google_login')
      return customer
    })
    if (!id) {
      res.redirect(303,id === null ? failed : origin + '/login?google=collision&returnTo='+encodeURIComponent(identity.returnTo))
      return
    }
    res.cookie(cookie,token,{...options,maxAge:ttl*1000})
    res.redirect(303,origin + identity.returnTo)
  } catch {
    // Provider errors can include codes and credentials. Never log or forward them.
    res.redirect(303,failed)
  }
})

app.post(['/auth/workspace/login','/auth/register','/auth/login'], async (req, res) => {
  if (!allowed()) { res.set('Retry-After','60').sendStatus(429); return }
  const workspaceLogin = req.path === '/auth/workspace/login'
  const registering = req.path === '/auth/register'
  const data = credentials(req.body, registering)
  if (!data) { res.sendStatus(400); return }
  if (!pool) { res.sendStatus(503); return }
  const { email, password, name } = data
  const token = randomBytes(32).toString('hex')
  const status = await transaction(async db => {
    let id = randomUUID()
    if (registering) {
      const inserted = await db.query(
        "INSERT INTO users(id,email,display_name,password_hash) VALUES ($1,$2,$3,$4) ON CONFLICT(email) DO NOTHING",
        [id,email,name,await hashPassword(password)])
      if (!inserted.rowCount) return 409
    } else {
      const user = (await db.query('SELECT id,password_hash,disabled_at,role FROM users WHERE email=$1 FOR SHARE', [email])).rows[0]
      if (!await verifyPassword(password, user?.password_hash) || !user || user.disabled_at) {
        await db.query("INSERT INTO audit_events(action) VALUES ('login_denied')")
        return 401
      }
      if (workspaceLogin ? !isWorkspaceRole(user.role) : access(user.role) !== 200) {
        await db.query("INSERT INTO audit_events(actor_id,action) VALUES ($1,'login_scope_denied')",[user.id])
        return 403
      }
      id = user.id
    }
    await issue(db,req,id,token,registering ? 'register' : workspaceLogin ? 'workspace_login' : 'login')
    return 204
  })
  if (status === 204) res.cookie(cookie,token,{...options,maxAge:ttl*1000})
  res.sendStatus(status)
})

app.all(['/auth/account-summary','/auth/payments','/auth/reviews','/auth/workspace/support/reviews','/auth/security','/auth/notifications','/auth/test-review','/auth/workspace/finance/test-reviews','/auth/holds','/auth/group-reservations','/auth/group-waitlist','/auth/planning-circles','/auth/collections','/auth/test-payment','/auth/workspace/marketing/demo-campaigns','/auth/workspace/support/demo-cases','/auth/workspace/ops/demo-fulfilment','/auth/workspace/finance/demo-report','/auth/workspace/partner/packages','/auth/workspace/partner-applications','/auth/workspace/admin/catalog','/auth/partner-application','/auth/workspace','/auth/support','/auth/bookings','/auth/trips','/auth/wishlist','/auth/me','/auth/profile','/auth/logout'], async (req,res) => {
  const marketing = req.path === '/auth/workspace/marketing/demo-campaigns'
  const moderation = req.path==='/auth/workspace/support/reviews'
  const feedback = req.path==='/auth/reviews'
  const handling = req.path === '/auth/workspace/support/demo-cases'
  const ops = req.path === '/auth/workspace/ops/demo-fulfilment'
  const exceptions = req.path==='/auth/workspace/finance/test-reviews'
  const cancellation = req.path==='/auth/test-review'
  const finance = req.path === '/auth/workspace/finance/demo-report'
  const proposing = req.path === '/auth/workspace/partner/packages'
  const reviews = req.path === '/auth/workspace/partner-applications'
    const catalogueAdmin=req.path==='/auth/workspace/admin/catalog'
  const applying = req.path === '/auth/partner-application'
  const workspace = req.path === '/auth/workspace'
  const tickets = req.path === '/auth/support'
  const security = req.path==='/auth/security'
  if (security && req.originalUrl.includes('?')) {res.sendStatus(400);return}
  const history = req.path==='/auth/payments'
  const notices = req.path==='/auth/notifications'
  const holding = req.path === '/auth/holds'
    const group = req.path === '/auth/group-reservations'
  const sandbox = req.path === '/auth/bookings'
  const planning = req.path === '/auth/trips'
  const saved = req.path === '/auth/wishlist'
  const waitlist=req.path==='/auth/group-waitlist'
  const circles=req.path==='/auth/planning-circles'
  const collections=req.path==='/auth/collections'
  const summary=req.path==='/auth/account-summary'
  const read = summary || history || finance || workspace || req.path === '/auth/me' || ((saved || planning || exceptions || cancellation || security || notices || holding || group || waitlist || circles || collections || sandbox || tickets || applying || reviews || catalogueAdmin || proposing || ops || feedback || moderation || handling || marketing) && req.method === 'GET')
  const logout = req.path === '/auth/logout'
  if (req.method !== (read ? 'GET' : 'POST')) { res.sendStatus(405); return }
  const token = tokenPattern.exec(req.headers.cookie || '')?.[1]
  if (!token) { res.sendStatus(401); return }
  const hash = digest(token)
  const result = await transaction(async db => {
    const user = (await db.query(`SELECT u.id,u.email,u.display_name AS name,u.role,s.expires_at
      FROM users u JOIN sessions s ON s.user_id=u.id
      WHERE s.token_hash=$1 AND s.revoked_at IS NULL AND s.expires_at>clock_timestamp()
      AND u.disabled_at IS NULL FOR UPDATE OF u,s`, [hash])).rows[0]
    if (!user || !(user.expires_at instanceof Date && user.expires_at.getTime()>Date.now())) return {status:401}
    if (marketing) return campaigns(db,user,hash,read,req.query,req.body)
    if (feedback || moderation) return privateReviews(db,user,hash,moderation,read,req.query,req.body)
    if (handling) return cases(db,user,hash,read,req.query,req.body)
    if (ops) return fulfilment(db,user,hash,read,req.query,req.body)
    if (exceptions || cancellation) return testReview(db,user,hash,exceptions,read,req.query,req.body)
    if (finance) return financeReport(db,user,hash,req.query)
    if(catalogueAdmin)return adminCatalog(db,user,hash,read,req.query,req.body)
      if (proposing) return proposals(db,user,hash,read,req.query,req.body)
    if (reviews) return reviewQueue(db,user,hash,read,req.query,req.body)
    if (workspace) {
      const role:unknown = user.role
      const scope = req.query.scope === undefined ? role : req.query.scope
      if (Object.keys(req.query).some(key=>key!=='scope') || !isWorkspaceRole(role) || !workspaceAccess(role,scope)) {
        return {status:403}
      }
      return {status:200,user:{name:user.name,email:user.email,role,capability:capabilities[role]}}
    }
    if (!logout && access(user.role) !== 200) return {status:403}
    if(summary)return accountSummary(db,user,hash,req.query)
    if (security) {
      const settings=await accountSecurity(db,user.id,hash,read,req.body)
      return {...settings,deadline:user.expires_at}
    }
    if (req.path==='/auth/test-payment' && !checkout()) return {status:429}
    if (req.path==='/auth/test-payment') return prepare(db,user.id,hash,req.body)
    if (applying) return partnerApplication(db,user.id,read,req.query,req.body)
    if (tickets) return support(db,user.id,read,req.query,req.body)
    if (history) return paymentHistory(db,user.id,hash,req.query)
    if (notices) return inbox(db,user.id,hash,read,req.query,req.body)
    if(collections){if(!read&&!collectionQuota())return {status:429};return privateCollections(db,user.id,hash,read,req.query,req.body)}
    if(circles){if(!read&&!circleQuota())return {status:429};return planningCircle(db,user.id,hash,read,req.query,req.body)}
    if(waitlist)return groupWaitlist(db,user.id,hash,read,req.query,req.body)
    if(group) return groupReservations(db,user.id,hash,read,req.query,req.body)
      if (holding) return holds(db,user.id,hash,read,req.query,req.body)
    if(sandbox&&isPackageCheckout(read,req.query,req.body)){if(!read&&!checkout())return {status:429};return packageCheckout(db,user.id,read,req.query,req.body)}
    if (sandbox) return bookings(db,user.id,read,req.query,req.body)
    if (planning) return trips(db,user.id,read,req.query,req.body)
    if (saved) return wishlist(db,user.id,read,req.body)
    if (read) return {status:200, user:{id:user.id,email:user.email,name:user.name,role:user.role}}
    if (logout) {
      await db.query('UPDATE sessions SET revoked_at=now() WHERE token_hash=$1', [hash])
    } else {
      if (!validName(req.body?.name) || Object.keys(req.body).length !== 1) return {status:400}
      await db.query('UPDATE users SET display_name=$1 WHERE id=$2', [req.body.name.trim(),user.id])
    }
    await db.query('INSERT INTO audit_events(actor_id,action) VALUES ($1,$2)', [user.id,logout ? 'logout' : 'profile_updated'])
    return {status:204}
  })
  if (result.status===429) res.set('Retry-After','60')
  // A stale request must not erase a newer cookie after rotation.
  if (logout && result.status===204) res.clearCookie(cookie,options)
  if ('change' in result && result.change) {
    const changed=await result.change()
    if (changed.token) res.cookie(cookie,changed.token,{...options,expires:result.deadline})
    res.sendStatus(changed.status)
    return
  }
  if ('security' in result && result.security) {res.json(result.security);return}
  if ('finish' in result && result.finish) { res.json(await result.finish()); return }
  if ('inbox' in result) res.json(result.inbox)
  else if ('report' in result) res.json(result.report)
  else if ('items' in result) res.json(result.items)
  else if ('user' in result) res.json(result.user)
  else res.sendStatus(result.status ?? 503)
})

const errors: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err.code==='P0190') { res.sendStatus(409); return }
  res.sendStatus([400,413,415].includes(err.status) ? err.status : 503)
}
app.use(errors)
app.use((_req,res)=>{res.sendStatus(404)})
