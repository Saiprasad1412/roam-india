GRANT USAGE ON SCHEMA public TO travel_app;
GRANT SELECT ON schema_versions, users, sessions TO travel_app;
GRANT INSERT (id,email,display_name,password_hash,google_subject), UPDATE (display_name) ON users TO travel_app;
GRANT INSERT (token_hash,user_id,expires_at), UPDATE (revoked_at) ON sessions TO travel_app;
GRANT INSERT (actor_id,action) ON audit_events TO travel_app;
GRANT SELECT ON public_catalog TO travel_app;
GRANT SELECT, INSERT (user_id, package_slug), DELETE ON customer_wishlist TO travel_app;
GRANT SELECT, DELETE,
      INSERT (user_id, package_slug, destination, start_date, travelers, stay, meals, transport, notes),
      UPDATE (package_slug, destination, start_date, travelers, stay, meals, transport, notes, updated_at)
      ON trip_plans TO travel_app;
GRANT SELECT ON demo_checkout TO travel_app;
GRANT SELECT,
      INSERT (user_id,request_key,draft,revision,slug,title,pickup,start_date,travelers,price),
      UPDATE (cancelled_at)
      ON demo_bookings TO travel_app;
GRANT SELECT, INSERT (user_id,booking_id,category,subject),
      UPDATE (status,updated_at) ON support_tickets TO travel_app;
GRANT SELECT, INSERT (user_id,ticket_id,message) ON support_messages TO travel_app;
GRANT SELECT,
      INSERT (user_id,organization,region,services,profile),
      UPDATE (organization,region,services,profile,status)
      ON partner_applications TO travel_app;
GRANT SELECT (application_id,reviewed_revision,decision) ON partner_reviews TO travel_app;
GRANT EXECUTE ON FUNCTION submitted_profiles(uuid),record_demo_review(uuid,integer,text) TO travel_app;
GRANT SELECT,
      INSERT (owner_id,title,destination,region,days,price_inr,pickup,inclusions,exclusions,stay,meals,transport,guide),
      UPDATE (title,destination,region,days,price_inr,pickup,inclusions,exclusions,stay,meals,transport,guide,status)
      ON partner_proposals TO travel_app;
GRANT EXECUTE ON FUNCTION public.finance_demo_report(date,date) TO travel_app;
GRANT EXECUTE ON FUNCTION public.demo_ops_queue(), public.set_demo_ops_check(text,text,boolean) TO travel_app;
GRANT SELECT (id,ticket_id,message,created_at) ON public.demo_case_responses TO travel_app;
GRANT EXECUTE ON FUNCTION public.demo_case_queue(), public.demo_case_thread(text), public.change_demo_case(text,text,uuid,text) TO travel_app;
GRANT SELECT, INSERT (owner_id,title,category,objective,channel,copy_text,planned),
      UPDATE (title,category,objective,channel,copy_text,planned,status)
      ON public.demo_campaigns TO travel_app;
GRANT SELECT ON public.public_services TO travel_app;
GRANT EXECUTE ON FUNCTION public.test_reserve(uuid,bytea,uuid,boolean), public.test_order(uuid,text), public.test_capture(text,text,bigint,text) TO travel_app;
GRANT SELECT ON public.public_departures TO travel_app;
GRANT EXECUTE ON FUNCTION public.customer_holds(uuid,bytea,text,uuid,integer,uuid) TO travel_app;
GRANT EXECUTE ON FUNCTION public.test_binding(uuid,bytea,uuid,uuid) TO travel_app;
GRANT EXECUTE ON FUNCTION public.test_review(uuid,bytea,boolean,uuid,text) TO travel_app;
GRANT EXECUTE ON FUNCTION public.customer_inbox(uuid,bytea,uuid,integer,uuid) TO travel_app;
GRANT EXECUTE ON FUNCTION public.change_customer_password(uuid,bytea,text,text,bytea) TO travel_app;
GRANT EXECUTE ON FUNCTION public.private_review(uuid,bytea,boolean,text,uuid,integer,integer,text,integer) TO travel_app;
GRANT EXECUTE ON FUNCTION public.customer_payment_history(uuid,bytea,uuid,integer) TO travel_app;
GRANT INSERT(tier,custom_days,custom_stops), UPDATE(tier,custom_days,custom_stops), SELECT(tier,custom_days,custom_stops) ON trip_plans TO travel_app;
GRANT INSERT(tier,tier_snapshot), SELECT(tier,tier_snapshot) ON demo_bookings TO travel_app;
GRANT INSERT(start_mode,origin_city,transfer_band,custom_services), UPDATE(start_mode,origin_city,transfer_band,custom_services), SELECT(start_mode,origin_city,transfer_band,custom_services) ON trip_plans TO travel_app;
GRANT SELECT ON public_group_departures TO travel_app;
GRANT EXECUTE ON FUNCTION demo_group_action(uuid,bytea,text,uuid,integer,uuid), admin_catalog_action(uuid,bytea,text,text,text,jsonb) TO travel_app;

-- 033: optional private day plan, same existing owner RLS.
GRANT INSERT(custom_itinerary), UPDATE(custom_itinerary) ON trip_plans TO travel_app;

GRANT EXECUTE ON FUNCTION public.demo_group_waitlist_action(uuid,bytea,text,uuid,integer) TO travel_app;

GRANT EXECUTE ON FUNCTION public.planning_circle_action(uuid,bytea,text,uuid,uuid,jsonb,bytea) TO travel_app;

GRANT EXECUTE ON FUNCTION public.private_collection_action(uuid,bytea,text,uuid,uuid,jsonb) TO travel_app;

-- 040: owner-RLS scoped private custom preferences.
GRANT SELECT(custom_preferences), INSERT(custom_preferences), UPDATE(custom_preferences) ON trip_plans TO travel_app;
GRANT SELECT(meal_option), INSERT(meal_option), UPDATE(meal_option) ON trip_plans TO travel_app;

-- 043: owner-scoped demo payment simulator, no external payments.
GRANT SELECT,INSERT(user_id,request_key,selection,revision,amount),UPDATE(state,booking_id) ON package_checkout_attempts TO travel_app;
GRANT INSERT(traveller_details,simulation_payment_id) ON demo_bookings TO travel_app;
-- 045: private contact and authoritative incremental transport allowance
GRANT INSERT(booking_contact,checkout_transport,transport_supplement) ON demo_bookings TO travel_app;
GRANT INSERT(transport_request) ON package_checkout_attempts TO travel_app;
GRANT SELECT(catalog_snapshot) ON trip_plans TO travel_app;
