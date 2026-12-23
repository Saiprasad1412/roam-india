import { readdir, readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { pool, transaction } from './db.js'

const folder = new URL('../../../database/migrations/', import.meta.url)
try {
  await transaction(async db => {
    await db.query('SELECT pg_advisory_xact_lock(245501)')
    await db.query('CREATE TABLE IF NOT EXISTS schema_versions (name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz DEFAULT now())')
    for (const name of (await readdir(folder)).filter(n => /^\d{3}_\w+\.sql$/.test(n)).sort()) {
      const sql = (await readFile(new URL(name, folder), 'utf8')).replace(/\r\n/g, '\n')
      const checksum = createHash('sha256').update(sql).digest('hex')
      const prior = await db.query('SELECT checksum FROM schema_versions WHERE name=$1', [name])
      if (prior.rowCount) {
        if (prior.rows[0].checksum !== checksum) throw new Error('Migration changed')
        continue
      }
      await db.query(sql)
      await db.query('INSERT INTO schema_versions(name,checksum) VALUES ($1,$2)', [name, checksum])
    }
  })
  console.log('Local migrations complete')
} catch {
  console.error('Migration failed. Check local configuration, ownership and migration checksums.')
  process.exitCode = 1
} finally { await pool?.end() }
