import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

export function validName(value: unknown): value is string {
  return typeof value === 'string' && !!value.trim() && value.length <= 80 && !/[\u0000-\u001f\u007f]/.test(value)
}

export function validPassword(value:unknown):value is string {
  return typeof value==='string' && value.length>=12 && value.length<=128 && !!value.trim()
}

export function credentials(input: unknown, registering: boolean) {
  if (!input || typeof input !== 'object') return
  const {email, password, name} = input as Record<string, unknown>
  if (Object.keys(input).some(k => !['email','password', ...(registering ? ['name'] : [])].includes(k))) return
  if (typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      !/^[!-~]+$/.test(email.trim()) || !validPassword(password) || (registering && !validName(name))) return
  return { email: email.trim().toLowerCase(), password, name: typeof name === 'string' ? name.trim() : '' }
}

function derive(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 },
      (err, key) => err ? reject(err) : resolve(key)))
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16)
  return ['s1', salt.toString('hex'), (await derive(password, salt)).toString('hex')].join(':')
}

export async function verifyPassword(password: string, encoded?: string) {
  const [version, salt, expected] = (encoded || '').split(':')
  const actual = await derive(password, salt ? Buffer.from(salt, 'hex') : randomBytes(16))
  return version === 's1' && /^[a-f0-9]{128}$/.test(expected ?? '') && timingSafeEqual(actual, Buffer.from(expected, 'hex'))
}

export const digest = (token: string) => createHash('sha256').update(token).digest()
export const access = (role?: string) => !role ? 401 : role === 'customer' ? 200 : 403

// One local BFF, one bounded quota. Never trust client forwarding headers.
export function limiter(max=12) {
  let start = Date.now()
  let count = 0
  return () => {
    if (Date.now() - start >= 60000) { start = Date.now(); count = 0 }
    return ++count <= max
  }
}
