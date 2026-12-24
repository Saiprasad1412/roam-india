# Two-session test capture races

This is a disposable database exercise. Never connect it to the running application. Use an isolated loopback scratch database named travel_race with schema migrations 001–020, existing owner and restricted runtime permissions as documented in database/migrations/README.md, and only database/seeds/catalog.sql. Apply the numbered SQL directly in order on the empty scratch database. The app migration runner is deliberately restricted to travel_local. Do not copy user data or change the application's configuration.

From the project root open two independent interactive psql sessions as the existing owner with SET ROLE authority. Use the real local role names. Disable command history in both terminals via PSQL_HISTORY pointing to the Windows null device NUL. No credentials in commands or files.

    psql -X -h 127.0.0.1 -d travel_race -U travel_owner -v ON_ERROR_STOP=1 -v runtime_role=travel_app

In A only run the setup once. It commits one synthetic customer with unusable password and random session digest plus four independent cases. An uncommitted fixture cannot be shared between sessions.

    \i database/tests/race_setup.sql

In B run SELECT pg_backend_pid(); and note the numeric PID. In A replace 12345 with that PID.

    \set waiter 12345

For each row below run the following in A with the row number and A operation, then in B with the same number and B operation. Example for A in row 1

    \set n 1
    \set op capture
    \i database/tests/race_step.sql

| n | A first | B waits | Expected after commit |
| --- | --- | --- | --- |
| 1 | capture | release | captured, release 409, zero remaining |
| 2 | release | capture | released, capture review, two remaining |
| 3 | capture | cancel | captured, cancellation blocked by P0190, zero remaining |
| 4 | cancel | capture | cancelled, capture review, two seats held until original expiry |

After A finishes its step leave its transaction open. Start B's step. While B waits, run in A

    SELECT pg_backend_pid() = ANY(pg_blocking_pids(:waiter)) AS blocked_by_a;

Require true for each row. A false result is not evidence of contention. Check again promptly or mark the run inconclusive. Then COMMIT in A and wait for B. COMMIT in B except row 3 where the expected trigger exception requires ROLLBACK. A timeout, unexpected error or deadlock fails the run. Use interactive sessions so ON_ERROR_STOP returns control after the expected error. Each lock wait is capped at 45 seconds. Finish all cases before the ten-minute holds expire. Do not print psql variables containing synthetic hashes.

After all four cases run in A

    \i database/tests/race_check.sql

Record the four blocking observations and the assertion result separately. This exercises the restricted SQL boundary directly without gateway calls, signatures, HTTP or timing sleeps. It does not test capture against a third competing hold, connection loss, multiple API workers or production isolation settings. Dispose of the isolated scratch database via the owner's normal cleanup procedure, including after an interrupted run. Rolling back just one session cannot remove the committed setup.

Verified 2026-12-24 locally: all four races passed final invariant check with a 5-second first-transaction barrier. Schema-only restore needs seed roles from migration 001 in addition to fictional catalogue. Provisioner used only for isolated scratch setup; runtime function calls ran under the existing travel_app role. Removed verified synthetic-only scratch after test. No customer data copied. This is a functional concurrency result, not production load or security certification.
