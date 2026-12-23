import express, { type ErrorRequestHandler } from 'express'
import { randomBytes, randomUUID } from 'node:crypto'
import { pool, transaction } from './db.js'
import { access, credentials, digest, hashPassword, limiter, validName, verifyPassword } from './modules/security.js'

export const app = express()
app.disable('x-powered-by')
app.enable('strict routing')
app.enable('case sensitive routing')
const origin = process.env.WEB_ORIGIN || 'http://localhost:3000'
if (!/^https?:\/\/(localhost|127\.0\.0\.1):\d{1,5}$/.test(origin)) throw new Error('Expected loopback WEB_ORIGIN')
const secure = origin.startsWith('https:')
const cookie = secure ? '__Host-travel_sid' : 'travel_local_sid'
const options = { httpOnly: true, secure, sameSite: 'lax' as const, path: '/' }
const allowed = limiter()
const ttl = 8 * 3600
const tokenPattern = new RegExp('(?:^|; *)' + cookie + '=([a-f0-9]{64})(?:;|$)')

app.get('/health', (_, res) => { res.json({status:'ok'}) })
app.get('/ready', async (_, res) => {
  if (!pool) { res.sendStatus(503); return }
  const result = await pool.query("SELECT 1 FROM schema_versions WHERE name='001_identity.sql'")
  res.sendStatus(result.rowCount ? 200 : 503)
})

app.use('/auth', (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  if (req.method !== 'GET' && (req.get('origin') !== origin || !req.is('application/json') ||
      req.get('x-travel-request') !== '1')) {
    res.sendStatus(403)
    return
  }
  next()
}, express.json({limit:'4kb', inflate:false}))

app.post(['/auth/register','/auth/login'], async (req, res) => {
  if (!allowed()) { res.set('Retry-After','60').sendStatus(429); return }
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
      if (access(user.role) !== 200) return 403
      id = user.id
    }
    const old = tokenPattern.exec(req.headers.cookie || '')?.[1]
    if (old) await db.query('UPDATE sessions SET revoked_at=now() WHERE token_hash=$1', [digest(old)])
    await db.query("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES ($1,$2,now()+$3 * interval '1 second')",
      [digest(token),id,ttl])
    await db.query('INSERT INTO audit_events(actor_id,action) VALUES ($1,$2)', [id,registering ? 'register' : 'login'])
    return 204
  })
  if (status === 204) res.cookie(cookie,token,{...options,maxAge:ttl*1000})
  res.sendStatus(status)
})

app.all(['/auth/me','/auth/profile','/auth/logout'], async (req,res) => {
  const read = req.path === '/auth/me'
  const logout = req.path === '/auth/logout'
  if (req.method !== (read ? 'GET' : 'POST')) { res.sendStatus(405); return }
  const token = tokenPattern.exec(req.headers.cookie || '')?.[1]
  if (!token) { res.sendStatus(401); return }
  const hash = digest(token)
  const result = await transaction(async db => {
    const user = (await db.query(`SELECT u.id,u.email,u.display_name AS name,u.role
      FROM users u JOIN sessions s ON s.user_id=u.id
      WHERE s.token_hash=$1 AND s.revoked_at IS NULL AND s.expires_at>now()
      AND u.disabled_at IS NULL FOR UPDATE OF s,u`, [hash])).rows[0]
    if (!user) return {status:401}
    if (!logout && access(user.role) !== 200) return {status:403}
    if (read) return {status:200, user}
    if (logout) {
      await db.query('UPDATE sessions SET revoked_at=now() WHERE token_hash=$1', [hash])
    } else {
      if (!validName(req.body?.name) || Object.keys(req.body).length !== 1) return {status:400}
      await db.query('UPDATE users SET display_name=$1 WHERE id=$2', [req.body.name.trim(),user.id])
    }
    await db.query('INSERT INTO audit_events(actor_id,action) VALUES ($1,$2)', [user.id,logout ? 'logout' : 'profile_updated'])
    return {status:204}
  })
  if (logout || result.status === 401) res.clearCookie(cookie,options)
  if ('user' in result) res.json(result.user)
  else res.sendStatus(result.status)
})

const errors: ErrorRequestHandler = (err, _req, res, _next) => {
  res.sendStatus([400,413,415].includes(err.status) ? err.status : 503)
}
app.use(errors)
