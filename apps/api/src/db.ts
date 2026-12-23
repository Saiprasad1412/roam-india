import 'dotenv/config'
import pg from 'pg'

function connect(value?: string) {
  if (!value) return
  try {
    const url = new URL(value)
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
