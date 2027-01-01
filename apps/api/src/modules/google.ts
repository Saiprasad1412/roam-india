import { randomBytes } from 'node:crypto'
import { OAuth2Client } from 'google-auth-library'
import { digest, validName } from './security.js'

export const web = 'http://127.0.0.1:3100'
export const redirect = web + '/api/auth/google/callback'
export const hostedWeb = 'https://roam-india.onrender.com'
const random = () => randomBytes(32).toString('base64url')
export const lifetime = 300_000
type Claims = Record<string,unknown>
export type Identity = { subject:string, email:string, name:string }
export type Provider = {
  clientId:string
  redirectUri?:string
  exchange:(code:string, verifier:string) => Promise<Claims>
}

export function google(clientId?:string, secret?:string, origin?:string, options:{hosted?:boolean,enabled?:boolean}={}): Provider | undefined {
  if (!clientId?.trim() || !secret?.trim()) return
  if(options.hosted?options.enabled!==true||origin!==hostedWeb||!/^[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(clientId):origin!==web)return
  const redirectUri=origin+'/api/auth/google/callback'
  const client = new OAuth2Client(clientId, secret, redirectUri)
  return {
    clientId,redirectUri,
    async exchange(code, codeVerifier) {
      const { tokens } = await client.getToken({ code, codeVerifier, redirect_uri:redirectUri })
      if (!tokens.id_token) throw new Error('Missing identity')
      const ticket = await client.verifyIdToken({idToken:tokens.id_token, audience:clientId})
      return { ...ticket.getPayload() }
    },
  }
}

/** Only explicit internal customer paths; no external or arbitrary redirect destinations. */
export function googleReturnPath(value:unknown):string{
  if(typeof value!=='string'||value.length>1000||!value.startsWith('/')||value.startsWith('//')||/[\u0000-\u001f\u007f\\]/.test(value))return '/account'
  let url:URL
  try{url=new URL(value,'https://local.invalid')}catch{return '/account'}
  if(url.origin!=='https://local.invalid'||url.username||url.password)return '/account'
  const simple=['/collections','/collaborate','/account','/account/security','/account/privacy','/packages','/destinations','/group-departures','/services','/planner','/emi','/wishlist','/customize','/trips','/holds','/bookings','/checkout','/payments','/reviews','/support','/notifications','/become-partner']
  const slugPath=/^\/packages\/[a-z0-9][a-z0-9-]{0,79}$/
  const groupPath=/^\/group-departures\/[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/
  if(!simple.includes(url.pathname)&&!slugPath.test(url.pathname)&&!groupPath.test(url.pathname))return '/account'
  const keys=[...url.searchParams.keys()]
  const allowed=url.pathname==='/packages'?['q','destination','region','sort','days','budget','page','pickup','date','flex','theme','activity']:
    slugPath.test(url.pathname)?['tier','travelers','departure']:url.pathname==='/customize'?['package','tier','start','date','travelers','from','service','id']:
    url.pathname==='/bookings'||url.pathname==='/checkout'?['id','draft']:
    url.pathname==='/support'?['id','booking']:url.pathname==='/payments'?['booking']:[]
  if(keys.some(k=>!allowed.includes(k)||url.searchParams.getAll(k).length!==1||/[\u0000-\u001f\u007f\\]/.test(url.searchParams.get(k)??''))||(url.hash&&!['#departures','#my-reservations'].includes(url.hash)))return '/account'
  return url.pathname+url.search+url.hash
}
type Attempt = { binding:string, nonce:string, verifier:string, expires:number, returnTo:string }

export function flow(provider:Provider, now = Date.now) {
  const pending = new Map<string,Attempt>()
  return {
    start(returnTo?:unknown) {
      for (const [key, value] of pending) if (value.expires <= now()) pending.delete(key)
      if (pending.size >= 128) return
      const state = random()
      const attempt = {binding:random(), nonce:random(), verifier:random(), expires:now()+lifetime,returnTo:googleReturnPath(returnTo)}
      pending.set(state,attempt)
      const params = new URLSearchParams({
        client_id:provider.clientId, response_type:'code', redirect_uri:provider.redirectUri??redirect,
        scope:'openid email profile', state, nonce:attempt.nonce,
        code_challenge_method:'S256', code_challenge:digest(attempt.verifier).toString('base64url'),
      })
      return {binding:attempt.binding, url:'https://accounts.google.com/o/oauth2/v2/auth?' + params}
    },
    async finish(query:Claims, binding?:string): Promise<(Identity & {returnTo:string}) | undefined> {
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
      return {subject:c.sub,email:c.email.toLowerCase(),name:validName(c.name) ? c.name.trim() : 'Traveller',returnTo:attempt.returnTo}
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
