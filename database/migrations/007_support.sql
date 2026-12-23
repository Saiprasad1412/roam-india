CREATE UNIQUE INDEX demo_booking_owner_id ON demo_bookings(user_id,id);
CREATE TABLE support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  booking_id uuid,
  category text NOT NULL CHECK (category IN ('Account','Trip planning','Demo booking','Other')),
  subject text NOT NULL CHECK (length(trim(subject)) BETWEEN 1 AND 100),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed')),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  UNIQUE(user_id,id),
  FOREIGN KEY(user_id,booking_id) REFERENCES demo_bookings(user_id,id)
);
CREATE INDEX support_recent ON support_tickets(user_id,updated_at DESC);
CREATE TABLE support_messages (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL,
  ticket_id uuid NOT NULL,
  message text NOT NULL CHECK (length(trim(message)) BETWEEN 1 AND 800),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  FOREIGN KEY(user_id,ticket_id) REFERENCES support_tickets(user_id,id) ON DELETE CASCADE
);
CREATE INDEX support_thread ON support_messages(user_id,ticket_id,id);
REVOKE ALL ON support_tickets,support_messages FROM PUBLIC;
ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_tickets ON support_tickets
 USING (user_id=nullif(current_setting('travel.customer_id',true),'')::uuid)
 WITH CHECK (user_id=nullif(current_setting('travel.customer_id',true),'')::uuid);
CREATE POLICY own_messages ON support_messages FOR SELECT
 USING (user_id=nullif(current_setting('travel.customer_id',true),'')::uuid);
CREATE POLICY append_open ON support_messages FOR INSERT
 WITH CHECK (user_id=nullif(current_setting('travel.customer_id',true),'')::uuid AND EXISTS (
   SELECT FROM support_tickets t WHERE t.user_id=support_messages.user_id
     AND t.id=support_messages.ticket_id AND t.status='open'
 ));
