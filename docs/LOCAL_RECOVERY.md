# Synthetic PostgreSQL recovery rehearsal

## Boundary

Run only on an isolated PostgreSQL 17 test instance using loopback and D: storage. Never point a dump at travel_local, an application database or a copy of one. Do not use the application migration runner, connection string, customer fixtures or environment files. The source is built from tracked SQL on template0. Only seven named tables are eligible for the data archive. Schema is archived separately. No global roles, memberships, passwords or production access configuration are exported.

Use existing cluster roles. The seven rows in public.roles are application definitions. PostgreSQL roles are separate. This drill uses a non-superuser owner and an existing restricted runtime role with no administrative privileges or inherited data access. The owner must already be able to SET ROLE to the runtime for checks. Use an existing local provisioner authorized to create databases for that owner. No new role or membership is needed. Use a private console with existing local authentication. Do not put secrets in command lines or transcripts.

Stop on any failed command. Both scratch database names must be unused. Keep the databases isolated from other writers throughout. Discard an incomplete run via normal scratch cleanup before retrying. Do not reuse, clean or overwrite another database.

## Rehearsal

Run this PowerShell block from D:\TravelMarketplace. Substitute local role names, port and existing D: tool directory. Use matching PostgreSQL 17 tools. The provisioner is used only for fresh database creation. The input generator refuses to replace differing files. Archive files require a new directory each run.

```powershell
$ErrorActionPreference = 'Stop'
if ((Get-Location).Path -ne 'D:\TravelMarketplace') { throw 'Wrong project' }
$env:TEMP = $env:TMP = 'D:\TravelMarketplace\.tmp'
$env:PGCLIENTENCODING = 'UTF8'
$bin = 'D:\PostgreSQL\17\bin'
$owner = 'travel_owner'
$runtime = 'travel_app'
$provisioner = 'local_provisioner'
if ($owner -eq $runtime) { throw 'Separate roles required' }
function Confirm-DrillExit {
  if ($LASTEXITCODE -ne 0) { throw 'Stop recovery drill' }
}
node scripts/recovery-inputs.mjs
Confirm-DrillExit
$dir = New-Item -ItemType Directory -Path (Join-Path '.tmp/recovery' ([guid]::NewGuid().ToString()))
$schema = Join-Path $dir.FullName 'schema.dump'
$data = Join-Path $dir.FullName 'catalog.dump'
$local = @('-h','127.0.0.1','-p','5432')
$src = @('-U',$owner,'-d','travel_drill_source')
$dst = @('-U',$owner,'-d','travel_drill_restore')
$opts = @('-X','-v','ON_ERROR_STOP=1','-v',"runtime_role=$runtime")
foreach ($db in 'travel_drill_source','travel_drill_restore') {
  & "$bin\createdb.exe" @local -U $provisioner -T template0 -O $owner $db
  Confirm-DrillExit
}
& "$bin\psql.exe" @local @src @opts -f .tmp/recovery/v021/setup.sql
Confirm-DrillExit
& "$bin\psql.exe" @local @src @opts -f .tmp/recovery/v021/verify.sql
Confirm-DrillExit
& "$bin\pg_dump.exe" @local @src -Fc --schema-only -f $schema
Confirm-DrillExit
$tables = @('schema_versions','roles','catalog_destinations','catalog_operators','catalog_packages','catalog_services','demo_departures')
$include = foreach ($table in $tables) { "--table=public.$table" }
& "$bin\pg_dump.exe" @local @src -Fc --data-only --strict-names @include -f $data
Confirm-DrillExit
& "$bin\pg_restore.exe" --list $data
Confirm-DrillExit
$restore = @('--no-owner','--exit-on-error','--single-transaction')
& "$bin\pg_restore.exe" @local @dst @restore --section=pre-data $schema
Confirm-DrillExit
& "$bin\pg_restore.exe" @local @dst @restore $data
Confirm-DrillExit
& "$bin\pg_restore.exe" @local @dst @restore --section=post-data $schema
Confirm-DrillExit
& "$bin\psql.exe" @local @dst @opts -f .tmp/recovery/v021/verify.sql
Confirm-DrillExit
& "$bin\psql.exe" @local @dst @opts -f database/tests/discovery_plans.sql
Confirm-DrillExit
```

The owner recreates objects, preserving ACL statements. Do not add --no-acl. Each restore phase commits separately. Any phase failure invalidates the target. Confirm the archive list contains only the seven expected table data entries. Both checks must succeed. Verify all 21 migration names and normalized SHA-256 checksums, application roles, three destinations, one fictional operator, six packages, twelve services and eighteen departures with twelve seats each. All other application tables must be empty. Checks sample RLS, cancellation trigger, definer search path, valid indexes and runtime read/deny boundaries. These are discovery-only permissions, not the full application grants.

Record tool versions, elapsed times, archive sizes, check results and plans. After review have the owner dispose of only the two identified scratch databases and that run's generated directory. No automatic database deletion is included.

## Production gates

This does not establish recoverability for real users, historical rows or secrets. Production needs approved data classification, encrypted consistent backups, separately controlled keys and role provisioning, retention and deletion policies, immutable off-site copies, monitored WAL archiving and point-in-time restores. Define recovery time and data loss objectives with owners, measure restores at representative scale, validate access and integrity, reconcile external transactions before reopening writes, and exercise audited failover and rollback.

Verified local drill 2026-12-24: 20 migration hashes and data/permission invariants matched before and after restore. Archive 128681 bytes; restore 2.54 s; synthetic-only archive retained on D under ignored .tmp/recovery, both scratch databases removed after verifying no private tables populated. No live database backup, offsite copy, or recovery objective established.
