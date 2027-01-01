import pg from 'pg'
import {randomBytes,createHash} from 'node:crypto'
import {readFile,readdir,writeFile} from 'node:fs/promises'
const owner = new URL(process.env.ROAM_OWNER_DATABASE_URL||'')
if(owner.protocol!=='postgresql:' || !/^[a-z0-9.-]+\.neon\.tech$/.test(owner.hostname) || owner.hostname.includes('-pooler.') || owner.pathname!=='/roam_india' || owner.searchParams.get('sslmode')!=='require' || !owner.username || !owner.password) throw new Error('Dedicated direct Neon roam_india owner required')
const out=new URL('../.tmp/roam-hosted-runtime.env',import.meta.url)
try{await readFile(out);throw new Error('Runtime secret already exists; refusing bootstrap')}catch(e){if(e.code!=='ENOENT') throw e}
const password=randomBytes(32).toString('hex')
const runtime=new URL(owner);runtime.username='travel_app';runtime.password=password
// Save before committing the role: the secret is never written into tracked source or logs.
await writeFile(out,`DATABASE_URL=${runtime.href}\n`,{flag:'wx',mode:0o600})
const db=new pg.Client({host:owner.hostname,port:5432,database:'roam_india',user:decodeURIComponent(owner.username),password:decodeURIComponent(owner.password),ssl:{rejectUnauthorized:true},connectionTimeoutMillis:15000,statement_timeout:60000})
let stage='connection'
try{
 await db.connect();await db.query('BEGIN');await db.query('SELECT pg_advisory_xact_lock(245501)')
 stage='scope check'
 const check=await db.query("SELECT current_database() AS db, (SELECT count(*) FROM information_schema.tables WHERE table_schema='public')::int AS tables, EXISTS(SELECT 1 FROM pg_roles WHERE rolname='travel_app') AS role")
 if(check.rows[0].db!=='roam_india'||check.rows[0].tables!==0||check.rows[0].role)throw new Error('Non-empty database or existing role; refusing bootstrap')
 await db.query('REVOKE CREATE ON SCHEMA public FROM PUBLIC')
 const dir=new URL('../database/migrations/',import.meta.url)
 await db.query('CREATE TABLE schema_versions(name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz DEFAULT now())')
 const migrations=(await readdir(dir)).filter(n=>/^\d{3}_\w+\.sql$/.test(n)).sort()
 for(const name of migrations){
  stage=name;const sql=(await readFile(new URL(name,dir),'utf8')).replace(/\r\n/g,'\n');await db.query(sql);await db.query('INSERT INTO schema_versions(name,checksum) VALUES($1,$2)',[name,createHash('sha256').update(sql).digest('hex')])
 }
 const files=['catalog','south_india_itineraries','tour_tiers','legacy_itineraries','group_departures','tour_pacing','private_tier_transport','detailed_plans','sight_card_labels','detailed_assets','per_day_tier_schedule','verified_sight_images','tier_day_logistics','services','departures']
 for(const name of files){stage='seed '+name;const sql=(await readFile(new URL(`../database/seeds/${name}.sql`,import.meta.url),'utf8')).replace(/^\s*BEGIN;\s*/i,'').replace(/\s*COMMIT;\s*$/i,'');await db.query(sql)}
 stage='role/grants'; await db.query(`CREATE ROLE travel_app LOGIN PASSWORD '${password}' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS`)
 await db.query(await readFile(new URL('../database/hosted-runtime-grants.sql',import.meta.url),'utf8'))
 stage='synthetic counts'; const result=await db.query('SELECT (SELECT count(*) FROM users)::int users,(SELECT count(*) FROM demo_bookings)::int bookings,(SELECT count(*) FROM public_catalog)::int tours,(SELECT count(*) FROM public_group_departures)::int batches,(SELECT count(*) FROM schema_versions)::int migrations')
 const counts=result.rows[0];if(counts.users!==0||counts.bookings!==0||counts.tours!==13||counts.batches!==14||counts.migrations!==migrations.length)throw new Error('Unexpected synthetic fixture counts')
 await db.query('COMMIT');console.log(JSON.stringify(counts))
}catch(e){try{await db.query('ROLLBACK')}catch{};console.error('Hosted bootstrap stopped at '+stage+'; '+(e.code||'scope or validation')+'; do not retry until inspected. Runtime secret remains local.');process.exitCode=1}finally{await db.end()}
