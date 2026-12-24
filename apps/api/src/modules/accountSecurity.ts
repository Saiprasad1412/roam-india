import { randomBytes } from 'node:crypto'
import type { PoolClient } from 'pg'
import { transaction } from '../db.js'
import { digest, hashPassword, limiter, validPassword, verifyPassword } from './security.js'

const allowed = limiter(8)

export function changeInput(body:unknown) {
  if (!body || typeof body!=='object' || Object.keys(body).length!==2) return
  const {currentPassword,newPassword} = body as Record<string,unknown>
  if (!validPassword(currentPassword) || !validPassword(newPassword) ||
      Buffer.from(currentPassword).equals(Buffer.from(newPassword))) return
  return {currentPassword,newPassword}
}

export async function accountSecurity(db:PoolClient,id:string,hash:Buffer,read:boolean,body:unknown) {
  if (read) {
    const {rows} = await db.query(`SELECT s.created_at,s.expires_at,u.password_hash IS NOT NULL AS has_password,
      (SELECT count(*)::int FROM sessions x WHERE x.user_id=u.id AND x.token_hash<>s.token_hash
        AND x.revoked_at IS NULL AND x.expires_at>clock_timestamp()) AS others
      FROM users u JOIN sessions s ON s.user_id=u.id WHERE u.id=$1 AND s.token_hash=$2`,[id,hash])
    return {status:200,security:rows[0]}
  }
  if (body && typeof body==='object' && Object.keys(body).length===1 &&
      'action' in body && body.action==='revokeOthers') {
    const result=await db.query(`UPDATE sessions SET revoked_at=clock_timestamp() WHERE user_id=$1
      AND token_hash<>$2 AND revoked_at IS NULL AND expires_at>clock_timestamp()`,[id,hash])
    if (result.rowCount) await db.query("INSERT INTO audit_events(actor_id,action) VALUES ($1,'customer_sessions_revoked')",[id])
    return {status:204}
  }
  const input=changeInput(body)
  if (!input) return {status:400}
  if (!allowed()) return {status:429}
  const {rows:[user]}=await db.query("SELECT password_hash FROM users WHERE id=$1 AND google_subject IS NULL",[id])
  if (!user?.password_hash) return {status:403}
  // Defer expensive work until the shared authentication transaction has committed.
  return {status:200,change:async()=>{
    if (!await verifyPassword(input.currentPassword,user.password_hash)) return {status:403}
    const encoded=await hashPassword(input.newPassword)
    const token=randomBytes(32).toString('hex')
    const ok=await transaction(async client=>{
      const {rows}=await client.query('SELECT change_customer_password($1,$2,$3,$4,$5) AS ok',
        [id,hash,user.password_hash,encoded,digest(token)])
      return rows[0].ok
    })
    return ok ? {status:204,token} : {status:409}
  }}
}
