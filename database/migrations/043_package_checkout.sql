-- New local full-payment simulator. No external payment provider or real reservation.
-- Historical booking and gateway rows remain untouched.
ALTER TABLE demo_bookings ADD COLUMN traveller_details jsonb;
ALTER TABLE demo_bookings ADD COLUMN simulation_payment_id uuid UNIQUE;
ALTER TABLE demo_bookings ADD CONSTRAINT demo_paid_details CHECK (
  (simulation_payment_id IS NULL AND traveller_details IS NULL) OR
  (simulation_payment_id IS NOT NULL AND traveller_details IS NOT NULL AND jsonb_typeof(traveller_details)='array'
    AND jsonb_array_length(traveller_details)=travelers)
);
CREATE TABLE package_checkout_attempts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 request_key uuid NOT NULL,
 selection jsonb NOT NULL CHECK(jsonb_typeof(selection)='object'),
 revision text NOT NULL CHECK(revision ~ '^[a-f0-9]{64}$'),
 amount bigint NOT NULL CHECK(amount>0),
 state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','failed','cancelled','expired','confirmed')),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 expires_at timestamptz NOT NULL DEFAULT clock_timestamp()+interval '15 minutes',
 booking_id uuid REFERENCES demo_bookings(id),
 UNIQUE(user_id,request_key),
 CHECK((state='confirmed')=(booking_id IS NOT NULL))
);
ALTER TABLE package_checkout_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_package_checkout_attempts ON package_checkout_attempts
 USING(user_id=nullif(current_setting('travel.customer_id',true),'')::uuid)
 WITH CHECK(user_id=nullif(current_setting('travel.customer_id',true),'')::uuid);
REVOKE ALL ON package_checkout_attempts FROM PUBLIC;
DO $$ BEGIN
 IF EXISTS(SELECT FROM pg_roles WHERE rolname='travel_app') THEN
  GRANT SELECT,INSERT(user_id,request_key,selection,revision,amount),UPDATE(state,booking_id) ON package_checkout_attempts TO travel_app;
  GRANT INSERT(traveller_details,simulation_payment_id) ON demo_bookings TO travel_app;
 END IF;
END $$;

-- The legacy provider and hold binding cannot be started for a paid simulator record.
CREATE FUNCTION guard_simulated_checkout_gateway() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
BEGIN
 IF EXISTS(SELECT FROM public.demo_bookings WHERE id=NEW.booking AND simulation_payment_id IS NOT NULL) THEN
  RAISE EXCEPTION 'Simulator checkout already settled' USING ERRCODE='P0190';
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION guard_simulated_checkout_gateway() FROM PUBLIC;
CREATE TRIGGER reject_simulated_test_intent BEFORE INSERT ON test_intents FOR EACH ROW EXECUTE FUNCTION guard_simulated_checkout_gateway();
CREATE TRIGGER reject_simulated_test_binding BEFORE INSERT ON test_bindings FOR EACH ROW EXECUTE FUNCTION guard_simulated_checkout_gateway();
