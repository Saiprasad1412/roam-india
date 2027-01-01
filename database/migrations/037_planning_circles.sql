-- Private planning only: no booking, payment, messaging or account data links.
CREATE TABLE planning_circles(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 title text NOT NULL CHECK(length(title) BETWEEN 1 AND 60),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 archived_at timestamptz
);
CREATE INDEX planning_circles_owner ON planning_circles(owner_id);
CREATE TABLE planning_circle_members(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 board_id uuid NOT NULL REFERENCES planning_circles(id) ON DELETE CASCADE,
 user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 slot integer NOT NULL CHECK(slot BETWEEN 1 AND 24),
 active boolean NOT NULL DEFAULT true,
 UNIQUE(board_id,user_id),UNIQUE(board_id,slot),UNIQUE(board_id,id)
);
CREATE INDEX planning_circle_member_user ON planning_circle_members(user_id,active);
CREATE TABLE planning_circle_invites(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 board_id uuid NOT NULL REFERENCES planning_circles(id) ON DELETE CASCADE,
 secret_hash bytea NOT NULL UNIQUE CHECK(octet_length(secret_hash)=32),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 expires_at timestamptz NOT NULL,
 consumed_at timestamptz,
 revoked_at timestamptz,
 CHECK(expires_at>created_at)
);
CREATE INDEX planning_circle_invite_board ON planning_circle_invites(board_id);
CREATE TABLE planning_circle_options(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 board_id uuid NOT NULL REFERENCES planning_circles(id) ON DELETE CASCADE,
 kind text NOT NULL CHECK(kind IN ('package','destination','date')),
 value text NOT NULL CHECK(length(value) BETWEEN 1 AND 80),
 label text NOT NULL CHECK(length(label) BETWEEN 1 AND 200),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 UNIQUE(board_id,kind,value),UNIQUE(board_id,id)
);
CREATE TABLE planning_circle_votes(
 board_id uuid NOT NULL,
 option_id uuid NOT NULL,
 member_id uuid NOT NULL,
 PRIMARY KEY(board_id,option_id,member_id),
 FOREIGN KEY(board_id,option_id) REFERENCES planning_circle_options(board_id,id) ON DELETE CASCADE,
 FOREIGN KEY(board_id,member_id) REFERENCES planning_circle_members(board_id,id) ON DELETE CASCADE
);
REVOKE ALL ON planning_circles,planning_circle_members,planning_circle_invites,planning_circle_options,planning_circle_votes FROM PUBLIC;
ALTER TABLE planning_circles ENABLE ROW LEVEL SECURITY;
ALTER TABLE planning_circle_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE planning_circle_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE planning_circle_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE planning_circle_votes ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION planning_circle_action(actor uuid,token bytea,op text,board uuid,target uuid,payload jsonb,secret_hash bytea)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE focus uuid; member public.planning_circle_members; circle public.planning_circles;
 invite_row public.planning_circle_invites; option_row public.planning_circle_options;
 owner boolean; title_value text; kind_value text; option_value text; option_label text;
 today date:=(clock_timestamp() AT TIME ZONE 'Asia/Kolkata')::date; chosen_date date;
 boards_json jsonb; detail_json jsonb:=NULL; now_at timestamptz;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' THEN RAISE EXCEPTION 'Require read committed'; END IF;
 PERFORM 1 FROM public.users u JOIN public.sessions s ON s.user_id=u.id
 WHERE u.id=actor AND u.role='customer' AND u.disabled_at IS NULL AND s.token_hash=token
   AND s.revoked_at IS NULL AND s.expires_at>clock_timestamp() FOR UPDATE OF u,s;
 IF NOT FOUND THEN RETURN '{"status":403}'; END IF;
 IF payload IS NULL THEN payload:='{}'::jsonb; END IF;
 IF jsonb_typeof(payload)<>'object' OR op IS NULL OR op NOT IN
 ('list','detail','create','invite','redeem','revoke-invite','remove-member','add-option','remove-option','vote','leave','archive')
 THEN RETURN '{"status":400}'; END IF;
 IF ((op IN ('list','create','redeem'))<>(board IS NULL))
 OR ((op IN ('revoke-invite','remove-member','remove-option','vote'))<>(target IS NOT NULL))
 OR ((op IN ('invite','redeem'))<>(secret_hash IS NOT NULL))
 OR (secret_hash IS NOT NULL AND octet_length(secret_hash)<>32)
 THEN RETURN '{"status":400}'; END IF;
 IF op NOT IN ('create','add-option','vote') AND payload<>'{}'::jsonb THEN RETURN '{"status":400}'; END IF;
 IF op='create' THEN
  IF jsonb_typeof(payload->'title') IS DISTINCT FROM 'string' OR payload- 'title'<>'{}'::jsonb THEN RETURN '{"status":400}'; END IF;
  title_value:=btrim(payload->>'title');
  IF length(title_value) NOT BETWEEN 1 AND 60 OR title_value~*'[[:cntrl:]@]|https?:|www\\.|[0-9]{7,}' THEN RETURN '{"status":400}'; END IF;
  IF (SELECT count(*) FROM public.planning_circles WHERE owner_id=actor)>=8
  OR (SELECT count(*) FROM public.planning_circle_members WHERE user_id=actor)>=30 THEN RETURN '{"status":409}'; END IF;
  INSERT INTO public.planning_circles(owner_id,title) VALUES(actor,title_value) RETURNING id INTO focus;
  INSERT INTO public.planning_circle_members(board_id,user_id,slot) VALUES(focus,actor,1);
 ELSIF op='list' THEN focus:=NULL;
 ELSE
  IF op='redeem' THEN
   SELECT i.board_id INTO focus FROM public.planning_circle_invites i WHERE i.secret_hash=planning_circle_action.secret_hash;
   IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
  ELSE focus:=board; END IF;
  SELECT * INTO circle FROM public.planning_circles c WHERE c.id=focus FOR UPDATE;
  IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
  now_at:=clock_timestamp();
  SELECT * INTO member FROM public.planning_circle_members m WHERE m.board_id=focus AND m.user_id=actor;
  IF op='redeem' THEN
   SELECT * INTO invite_row FROM public.planning_circle_invites i WHERE i.board_id=focus
     AND i.secret_hash=planning_circle_action.secret_hash FOR UPDATE;
   IF NOT FOUND OR circle.archived_at IS NOT NULL OR invite_row.revoked_at IS NOT NULL
   OR invite_row.consumed_at IS NOT NULL OR invite_row.expires_at<=now_at THEN RETURN '{"status":404}'; END IF;
   IF member.active THEN RETURN '{"status":409}'; END IF;
   IF (SELECT count(*) FROM public.planning_circle_members WHERE board_id=focus AND active)>=12
    OR (member.id IS NULL AND ((SELECT count(*) FROM public.planning_circle_members WHERE board_id=focus)>=24
    OR (SELECT count(*) FROM public.planning_circle_members WHERE user_id=actor)>=30)) THEN RETURN '{"status":409}'; END IF;
   IF member.id IS NULL THEN
    INSERT INTO public.planning_circle_members(board_id,user_id,slot)
      SELECT focus,actor,coalesce(max(slot),0)+1 FROM public.planning_circle_members WHERE board_id=focus;
   ELSE
    DELETE FROM public.planning_circle_votes v WHERE v.board_id=focus AND v.member_id=member.id;
    UPDATE public.planning_circle_members SET active=true WHERE id=member.id;
   END IF;
   UPDATE public.planning_circle_invites SET consumed_at=now_at WHERE id=invite_row.id;
  ELSE
   IF member.id IS NULL OR NOT member.active THEN RETURN '{"status":404}'; END IF;
   owner:=circle.owner_id=actor;
   IF op IN ('invite','revoke-invite','remove-member','add-option','remove-option','archive') AND NOT owner THEN RETURN '{"status":403}'; END IF;
   IF circle.archived_at IS NOT NULL AND NOT owner THEN RETURN '{"status":404}'; END IF;
   IF circle.archived_at IS NOT NULL AND op NOT IN ('detail','archive') THEN RETURN '{"status":409}'; END IF;
   IF op='detail' THEN NULL;
   ELSIF op='archive' THEN
    UPDATE public.planning_circles SET archived_at=coalesce(archived_at,now_at) WHERE id=focus;
    UPDATE public.planning_circle_invites SET revoked_at=now_at WHERE board_id=focus AND consumed_at IS NULL AND revoked_at IS NULL;
   ELSIF op='invite' THEN
    IF (SELECT count(*) FROM public.planning_circle_invites WHERE board_id=focus)>=24 OR
      (SELECT count(*) FROM public.planning_circle_invites WHERE board_id=focus AND revoked_at IS NULL AND consumed_at IS NULL AND expires_at>now_at)>=6 THEN RETURN '{"status":409}'; END IF;
    INSERT INTO public.planning_circle_invites(board_id,secret_hash,created_at,expires_at)
      VALUES(focus,planning_circle_action.secret_hash,now_at,now_at+interval '24 hours') ON CONFLICT ON CONSTRAINT planning_circle_invites_secret_hash_key DO NOTHING;
    IF NOT FOUND THEN RETURN '{"status":409}'; END IF;
   ELSIF op='revoke-invite' THEN
    UPDATE public.planning_circle_invites SET revoked_at=coalesce(revoked_at,now_at)
      WHERE id=target AND board_id=focus AND consumed_at IS NULL;
    IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
   ELSIF op='remove-member' OR op='leave' THEN
    IF op='leave' THEN
     IF owner THEN RETURN '{"status":409}'; END IF;
    ELSE
     SELECT * INTO member FROM public.planning_circle_members m WHERE m.id=target AND m.board_id=focus AND m.active;
     IF NOT FOUND OR member.user_id=circle.owner_id THEN RETURN '{"status":404}'; END IF;
    END IF;
    DELETE FROM public.planning_circle_votes v WHERE v.board_id=focus AND v.member_id=member.id;
    UPDATE public.planning_circle_members SET active=false WHERE id=member.id;
    IF op='leave' THEN focus:=NULL; END IF;
   ELSIF op='add-option' THEN
    IF jsonb_typeof(payload->'kind') IS DISTINCT FROM 'string' OR jsonb_typeof(payload->'value') IS DISTINCT FROM 'string'
       OR payload-ARRAY['kind','value']<>'{}'::jsonb THEN RETURN '{"status":400}'; END IF;
    kind_value:=payload->>'kind';option_value:=payload->>'value';
    IF length(option_value) NOT BETWEEN 1 AND 80 OR kind_value NOT IN ('package','destination','date') THEN RETURN '{"status":400}'; END IF;
    IF kind_value='package' THEN SELECT title INTO option_label FROM public.public_catalog WHERE slug=option_value;
    ELSIF kind_value='destination' THEN SELECT min(place) INTO option_label FROM public.public_catalog WHERE destination=option_value;
    ELSE
     IF option_value!~'^\d{4}-\d{2}-\d{2}$' THEN RETURN '{"status":400}'; END IF;
     BEGIN chosen_date:=option_value::date; EXCEPTION WHEN datetime_field_overflow OR invalid_datetime_format THEN RETURN '{"status":400}'; END;
     IF chosen_date<today OR chosen_date>today+365 OR to_char(chosen_date,'YYYY-MM-DD')<>option_value THEN RETURN '{"status":400}'; END IF;
     option_label:=option_value;
    END IF;
    IF option_label IS NULL THEN RETURN '{"status":404}'; END IF;
    IF EXISTS(SELECT 1 FROM public.planning_circle_options o WHERE o.board_id=focus AND o.kind=kind_value AND o.value=option_value) THEN NULL;
    ELSIF (SELECT count(*) FROM public.planning_circle_options WHERE board_id=focus)>=12 THEN RETURN '{"status":409}';
    ELSE INSERT INTO public.planning_circle_options(board_id,kind,value,label) VALUES(focus,kind_value,option_value,option_label); END IF;
   ELSIF op='remove-option' THEN
    DELETE FROM public.planning_circle_options WHERE id=target AND board_id=focus;
    IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
   ELSIF op='vote' THEN
    IF jsonb_typeof(payload->'approved') IS DISTINCT FROM 'boolean' OR payload-'approved'<>'{}'::jsonb THEN RETURN '{"status":400}'; END IF;
    SELECT * INTO option_row FROM public.planning_circle_options o WHERE o.id=target AND o.board_id=focus;
    IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
    IF (payload->>'approved')::boolean THEN
     IF (option_row.kind='package' AND NOT EXISTS(SELECT 1 FROM public.public_catalog WHERE slug=option_row.value))
     OR (option_row.kind='destination' AND NOT EXISTS(SELECT 1 FROM public.public_catalog WHERE destination=option_row.value))
     OR (CASE WHEN option_row.kind='date' THEN option_row.value::date<today ELSE false END) THEN RETURN '{"status":409}'; END IF;
     INSERT INTO public.planning_circle_votes(board_id,option_id,member_id) VALUES(focus,target,member.id) ON CONFLICT DO NOTHING;
    ELSE DELETE FROM public.planning_circle_votes WHERE board_id=focus AND option_id=target AND member_id=member.id; END IF;
   ELSE RETURN '{"status":400}'; END IF;
  END IF;
 END IF;

 SELECT coalesce(jsonb_agg(jsonb_build_object('id',c.id,'title',c.title,'role',CASE WHEN c.owner_id=actor THEN 'owner' ELSE 'member' END,
  'archived',c.archived_at IS NOT NULL,'memberCount',(SELECT count(*) FROM public.planning_circle_members x WHERE x.board_id=c.id AND x.active)) ORDER BY c.created_at DESC,c.id),'[]'::jsonb)
 INTO boards_json FROM public.planning_circles c JOIN public.planning_circle_members m ON m.board_id=c.id
 WHERE m.user_id=actor AND m.active AND (c.archived_at IS NULL OR c.owner_id=actor);
 IF focus IS NOT NULL THEN
  SELECT * INTO circle FROM public.planning_circles WHERE id=focus;
  SELECT * INTO member FROM public.planning_circle_members m WHERE m.board_id=focus AND m.user_id=actor AND m.active;
  IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
  owner:=circle.owner_id=actor;
  SELECT jsonb_build_object('id',circle.id,'title',circle.title,'role',CASE WHEN owner THEN 'owner' ELSE 'member' END,
   'archived',circle.archived_at IS NOT NULL,'memberCount',(SELECT count(*) FROM public.planning_circle_members m WHERE m.board_id=focus AND m.active),
   'members',CASE WHEN owner THEN (SELECT coalesce(jsonb_agg(jsonb_build_object('id',m.id,'label',CASE WHEN m.slot=1 THEN 'Owner' ELSE 'Traveller '||m.slot END,'active',m.active) ORDER BY m.slot),'[]'::jsonb) FROM public.planning_circle_members m WHERE m.board_id=focus) ELSE '[]'::jsonb END,
   'invites',CASE WHEN owner THEN (SELECT coalesce(jsonb_agg(jsonb_build_object('id',i.id,'created_at',i.created_at,'expires_at',i.expires_at,'status',CASE WHEN i.consumed_at IS NOT NULL THEN 'Used' WHEN i.revoked_at IS NOT NULL THEN 'Revoked' WHEN i.expires_at<=clock_timestamp() THEN 'Expired' ELSE 'Available' END) ORDER BY i.created_at DESC,i.id),'[]'::jsonb) FROM public.planning_circle_invites i WHERE i.board_id=focus) ELSE '[]'::jsonb END,
   'options',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',o.id,'kind',o.kind,'value',o.value,'label',o.label,
    'available',CASE WHEN o.kind='package' THEN EXISTS(SELECT 1 FROM public.public_catalog WHERE slug=o.value) WHEN o.kind='destination' THEN EXISTS(SELECT 1 FROM public.public_catalog WHERE destination=o.value) ELSE o.value::date>=today END,
    'approvals',(SELECT count(*) FROM public.planning_circle_votes v JOIN public.planning_circle_members m ON m.board_id=v.board_id AND m.id=v.member_id AND m.active WHERE v.board_id=focus AND v.option_id=o.id),
    'approvedByMe',EXISTS(SELECT 1 FROM public.planning_circle_votes v WHERE v.board_id=focus AND v.option_id=o.id AND v.member_id=member.id)) ORDER BY o.created_at,o.id),'[]'::jsonb) FROM public.planning_circle_options o WHERE o.board_id=focus)
  ) INTO detail_json;
 END IF;
 RETURN jsonb_build_object('status',200,'report',jsonb_build_object('boards',boards_json,'board',detail_json));
END $$;
REVOKE ALL ON FUNCTION planning_circle_action(uuid,bytea,text,uuid,uuid,jsonb,bytea) FROM PUBLIC;
