import 'dotenv/config'
import pg from 'pg'

export function connect(value?: string, hosted = process.env.ROAM_HOSTED_DEMO==='1') {
  if (!value) return
  try {
    const url = new URL(value)
    if (hosted) {
      if (url.protocol!=='postgresql:' || !/^[a-z0-9.-]+\.neon\.tech$/.test(url.hostname) ||
          url.pathname!=='/roam_india' || !url.username || !url.password || url.hash ||
          (url.port && url.port!=='5432') || [...url.searchParams.keys()].some(k=>!['sslmode','channel_binding'].includes(k)) ||
          url.searchParams.get('sslmode')!=='require') return
      const cloud = new pg.Pool({host:url.hostname,port:5432,database:'roam_india',user:decodeURIComponent(url.username),
        password:decodeURIComponent(url.password),ssl:{rejectUnauthorized:true},max:4,connectionTimeoutMillis:12000,statement_timeout:10000})
      cloud.on('error',()=>console.error('Database connection lost'))
      return cloud
    }
    if (url.protocol !== 'postgresql:' || url.hostname !== '127.0.0.1' ||
        url.search || url.hash || !url.username || !url.password || url.pathname !== '/travel_local') return
    const pool = new pg.Pool({
      host: '127.0.0.1', database: 'travel_local', port: Number(url.port || 5432),
      user: decodeURIComponent(url.username), password: decodeURIComponent(url.password),
      max: 6, connectionTimeoutMillis: 2500, statement_timeout: 5000,
    })
    pool.on('error', () => console.error('Database connection lost'))
    return pool
  } catch { return }
}

export const pool = connect(process.env.DATABASE_URL)

export async function transaction<T>(work: (client: pg.PoolClient) => Promise<T>) {
  if (!pool) throw new Error('Local database unavailable')
  const client = await pool.connect()
  let discard = false
  try {
    await client.query('BEGIN')
    const result = await work(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    try { await client.query('ROLLBACK') } catch { discard = true }
    throw error
  } finally { client.release(discard) }
}
