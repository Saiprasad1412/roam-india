import { randomBytes } from 'node:crypto'
import { OAuth2Client } from 'google-auth-library'
import { digest, validName } from './security.js'

export const web = 'http://127.0.0.1:3100'
export const redirect = web + '/api/auth/google/callback'
const random = () => randomBytes(32).toString('base64url')
export const lifetime = 300_000
type Claims = Record<string,unknown>
export type Identity = { subject:string, email:string, name:string }
export type Provider = {
  clientId:string
  exchange:(code:string, verifier:string) => Promise<Claims>
}

export function google(clientId?:string, secret?:string, origin?:string): Provider | undefined {
  if (!clientId?.trim() || !secret?.trim() || origin !== web) return
  const client = new OAuth2Client(clientId, secret, redirect)
  return {
    clientId,
    async exchange(code, codeVerifier) {
      const { tokens } = await client.getToken({ code, codeVerifier, redirect_uri:redirect })
      if (!tokens.id_token) throw new Error('Missing identity')
      const ticket = await client.verifyIdToken({idToken:tokens.id_token, audience:clientId})
      return { ...ticket.getPayload() }
    },
  }
}

type Attempt = { binding:string, nonce:string, verifier:string, expires:number }

export function flow(provider:Provider, now = Date.now) {
  const pending = new Map<string,Attempt>()
  return {
    start() {
      for (const [key, value] of pending) if (value.expires <= now()) pending.delete(key)
      if (pending.size >= 128) return
      const state = random()
      const attempt = {binding:random(), nonce:random(), verifier:random(), expires:now()+lifetime}
      pending.set(state,attempt)
      const params = new URLSearchParams({
        client_id:provider.clientId, response_type:'code', redirect_uri:redirect,
        scope:'openid email profile', state, nonce:attempt.nonce,
        code_challenge_method:'S256', code_challenge:digest(attempt.verifier).toString('base64url'),
      })
      return {binding:attempt.binding, url:'https://accounts.google.com/o/oauth2/v2/auth?' + params}
    },
    async finish(query:Claims, binding?:string): Promise<Identity | undefined> {
      const {state, code} = query
      if (typeof state !== 'string') return
      const attempt = pending.get(state)
      if (!attempt || binding !== attempt.binding) return
      pending.delete(state)
      if (attempt.expires <= now() || 'error' in query || typeof code !== 'string' || !code.trim() ||
          code.length > 4096 || ('iss' in query && query.iss !== 'https://accounts.google.com')) return
      const c = await provider.exchange(code,attempt.verifier)
      if ((c.iss !== 'https://accounts.google.com' && c.iss !== 'accounts.google.com') ||
          c.aud !== provider.clientId || (c.azp !== undefined && c.azp !== provider.clientId) ||
          c.nonce !== attempt.nonce || typeof c.exp !== 'number' || !Number.isFinite(c.exp) ||
          c.exp <= now()/1000 || c.email_verified !== true ||
          typeof c.sub !== 'string' || !/^[!-~]{1,255}$/.test(c.sub) ||
          typeof c.email !== 'string' || c.email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.email)) return
      return {subject:c.sub,email:c.email.toLowerCase(),name:validName(c.name) ? c.name.trim() : 'Traveller'}
    },
  }
}

type Customer = {id:string,role:string,disabled_at:unknown}
export async function resolveCustomer(identity:Identity, store:{
  bySubject:(subject:string)=>Promise<Customer | undefined>
  create:(identity:Identity)=>Promise<string | undefined>
}) {
  const user = await store.bySubject(identity.subject)
  if (user) return user.role === 'customer' && !user.disabled_at ? user.id : null
  // A conflict must never turn into a lookup or login by email.
  return store.create(identity)
}
