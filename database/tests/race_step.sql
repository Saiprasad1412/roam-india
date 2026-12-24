-- Run interactively. Leaves a successful transaction open for the lock barrier.
\set ON_ERROR_STOP on
BEGIN ISOLATION LEVEL READ COMMITTED;
SET LOCAL lock_timeout='45s';
SET LOCAL statement_timeout='50s';
SET LOCAL idle_in_transaction_session_timeout='60s';
DO $$ BEGIN
  IF current_database()<>'travel_race' THEN RAISE EXCEPTION 'Wrong database'; END IF;
END $$;
SELECT b.user_id AS actor,b.id AS booking,h.id AS seat,encode(s.token_hash,'hex') AS fixture_hash,
       i.order_id AS ord, 'pay_Race'||:'n' AS pay
  FROM test_intents i JOIN demo_bookings b ON b.id=i.booking JOIN test_bindings x ON x.booking=b.id
  JOIN demo_holds h ON h.id=x.hold_id JOIN sessions s ON s.user_id=b.user_id
  WHERE i.order_id='order_Race'||:'n' AND h.expires>clock_timestamp()+interval '1 minute'
  AND i.state='ordered' AND b.cancelled_at IS NULL AND h.released IS NULL
\gset
SET LOCAL ROLE :"runtime_role";
SELECT set_config('travel.customer_id',:'actor',true) IS NOT NULL AS scoped;
SELECT :'op'='capture' AS capturing, :'op'='release' AS releasing, :'op'='cancel' AS cancelling
\gset
\if :capturing
  SELECT test_capture(:'ord',:'pay',1000000,NULL);
\elif :releasing
  SELECT customer_holds(:'actor',decode(:'fixture_hash','hex'),'release',:'seat',NULL,NULL)->>'status';
\elif :cancelling
  UPDATE demo_bookings SET cancelled_at=clock_timestamp() WHERE id=:'booking' AND cancelled_at IS NULL;
\else
  ROLLBACK;
\endif
