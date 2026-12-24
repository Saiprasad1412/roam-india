// Offline only. No database driver, environment configuration or server connection.
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

assert.equal(resolve('.').toLowerCase(),'d:/travelmarketplace'.replaceAll('/','\\'))
const dir='database/migrations'
const names=readdirSync(dir).filter(n=>/^\d{3}_\w+\.sql$/.test(n)).sort()
assert.equal(names.length,22,'Review the restore manifest when migrations change')
const rows=names.map((name,i)=>{
  assert.equal(Number(name.slice(0,3)),i+1)
  const sql=readFileSync(dir+'/'+name,'utf8').replace(/\r\n/g,'\n')
  const hash=createHash('sha256').update(sql).digest('hex')
  return "('"+name+"','"+hash+"')"
}).join(',\n')

const setup=String.raw`\set ON_ERROR_STOP on
BEGIN;
DO $$
BEGIN
  IF current_database()<>'travel_drill_source' OR EXISTS(
    SELECT FROM pg_class WHERE relnamespace='public'::regnamespace
  ) THEN RAISE EXCEPTION 'Expected fresh synthetic source'; END IF;
END $$;
CREATE TABLE schema_versions(name text PRIMARY KEY,checksum text NOT NULL,applied_at timestamptz DEFAULT now());
`+names.map(n=>'\\i '+dir+'/'+n).join('\n')+
  '\nINSERT INTO schema_versions(name,checksum) VALUES '+rows+String.raw`;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO :"runtime_role";
GRANT SELECT ON schema_versions,public_catalog,public_services,public_departures TO :"runtime_role";
COMMIT;
\i database/seeds/catalog.sql
\i database/seeds/services.sql
\i database/seeds/departures.sql
`

const verify=String.raw`\set ON_ERROR_STOP on
BEGIN READ ONLY;
DO $$
DECLARE t record; populated boolean;
BEGIN
  IF current_database() NOT IN ('travel_drill_source','travel_drill_restore') THEN
    RAISE EXCEPTION 'Unexpected database'; END IF;
  IF EXISTS(SELECT FROM (VALUES `+rows+String.raw`) AS expected(name,checksum)
    FULL JOIN public.schema_versions v USING(name,checksum)
    WHERE expected.name IS NULL OR v.name IS NULL) THEN RAISE EXCEPTION 'Migration mismatch'; END IF;
  IF (SELECT array_agg(code ORDER BY code) FROM roles) IS DISTINCT FROM
      ARRAY['admin','customer','finance','marketing','ops','partner','support'] THEN
    RAISE EXCEPTION 'Application roles'; END IF;
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename NOT IN
    ('schema_versions','roles','catalog_destinations','catalog_operators','catalog_packages','catalog_services','demo_departures')
  LOOP
    EXECUTE format('SELECT EXISTS(SELECT FROM public.%I)',t.tablename) INTO populated;
    IF populated THEN RAISE EXCEPTION 'Non-fixture rows in %',t.tablename; END IF;
  END LOOP;
  IF (SELECT count(*) FROM catalog_destinations)<>3 OR (SELECT count(*) FROM catalog_operators)<>1
    OR (SELECT count(*) FROM catalog_packages)<>6 OR (SELECT count(*) FROM catalog_services)<>12
    OR (SELECT count(*) FROM demo_departures)<>18 OR NOT EXISTS(SELECT FROM catalog_operators WHERE slug='demo')
    THEN RAISE EXCEPTION 'Unexpected seed'; END IF;
  IF NOT EXISTS(SELECT FROM pg_class WHERE oid='demo_bookings'::regclass AND relrowsecurity)
    OR NOT EXISTS(SELECT FROM pg_trigger WHERE tgrelid='demo_bookings'::regclass AND tgname='test_cancel' AND tgenabled='O')
    OR NOT EXISTS(SELECT FROM pg_proc WHERE oid='test_capture(text,text,bigint,text)'::regprocedure
      AND prosecdef AND 'search_path=pg_catalog'=ANY(proconfig))
    OR EXISTS(SELECT FROM pg_index WHERE NOT indisvalid AND indrelid IN
      (SELECT oid FROM pg_class WHERE relnamespace='public'::regnamespace))
    THEN RAISE EXCEPTION 'Restored schema invariant'; END IF;
END $$;
SET LOCAL ROLE :"runtime_role";
DO $$
BEGIN
  IF EXISTS(SELECT FROM pg_roles WHERE rolname=current_user AND (rolsuper OR rolbypassrls OR rolcreaterole))
    OR has_schema_privilege('public','CREATE')
    OR has_table_privilege('users','SELECT') OR has_table_privilege('sessions','SELECT')
    OR has_table_privilege('catalog_packages','SELECT,INSERT,UPDATE,DELETE')
    OR has_table_privilege('public_catalog','INSERT,UPDATE,DELETE')
    OR has_function_privilege('test_capture(text,text,bigint,text)','EXECUTE')
    THEN RAISE EXCEPTION 'Excess drill privileges'; END IF;
  IF (SELECT count(*) FROM schema_versions)<>22 OR (SELECT count(*) FROM public_catalog WHERE demo)<>6
    OR (SELECT count(*) FROM public_services WHERE demo)<>12
    OR (SELECT count(*) FROM public_departures WHERE demo AND remaining=12)<>18
    OR (SELECT price FROM public_catalog WHERE slug='coffee-walk') IS DISTINCT FROM 9800
    THEN RAISE EXCEPTION 'Public projection mismatch'; END IF;
END $$;
ROLLBACK;
`
const output='.tmp/recovery/v022'
mkdirSync(output,{recursive:true})
for(const [name,data] of Object.entries({setup,verify})) {
  const file=output+'/'+name+'.sql'
  try { writeFileSync(file,data,{flag:'wx'}) }
  catch (err) {
    if (err.code!=='EEXIST') throw err
    assert.ok(readFileSync(file,'utf8')===data,'Existing recovery input differs. Use a fresh scratch directory.')
  }
}
console.log('Generated scratch SQL for '+names.length+' migrations. No database accessed.')
