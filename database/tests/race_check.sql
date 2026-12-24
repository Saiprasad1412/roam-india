\set ON_ERROR_STOP on
DO $$
DECLARE successes int;
BEGIN
  IF current_database()<>'travel_race' THEN RAISE EXCEPTION 'Wrong database'; END IF;
  SELECT count(*) INTO successes FROM test_intents i
    JOIN demo_bookings b ON b.id=i.booking JOIN test_bindings x ON x.booking=b.id
    JOIN demo_holds h ON h.id=x.hold_id JOIN public_departures d ON d.id=h.departure_id
    WHERE h.expires>clock_timestamp() AND i.payment=replace(i.order_id,'order_','pay_')
      AND i.amount=1000000 AND (
      (i.order_id IN ('order_Race1','order_Race3') AND i.state='captured'
        AND h.test_allocated_at IS NOT NULL AND h.released IS NULL AND b.cancelled_at IS NULL AND d.remaining=0)
      OR (i.order_id='order_Race2' AND i.state='review' AND h.test_allocated_at IS NULL
        AND h.released IS NOT NULL AND b.cancelled_at IS NULL AND d.remaining=2)
      OR (i.order_id='order_Race4' AND i.state='review' AND h.test_allocated_at IS NULL
        AND h.released IS NULL AND b.cancelled_at IS NOT NULL AND d.remaining=0));
  IF successes<>4 THEN RAISE EXCEPTION 'Unexpected race outcome or expired fixture'; END IF;
END $$;
