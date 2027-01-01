-- Private owner-organized travel ideas. No shared identity, booking, payments or inventory changes.
CREATE TABLE private_travel_collections(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 title text NOT NULL CHECK(length(title) BETWEEN 1 AND 60),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 archived_at timestamptz
);
CREATE INDEX private_travel_collections_owner ON private_travel_collections(owner_id);
CREATE TABLE private_travel_collection_items(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 collection_id uuid NOT NULL REFERENCES private_travel_collections(id) ON DELETE CASCADE,
 kind text NOT NULL CHECK(kind IN ('package','destination')),
 value text NOT NULL CHECK(length(value) BETWEEN 1 AND 80),
 label text NOT NULL CHECK(length(label) BETWEEN 1 AND 200),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 UNIQUE(collection_id,kind,value)
);
REVOKE ALL ON private_travel_collections,private_travel_collection_items FROM PUBLIC;
ALTER TABLE private_travel_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE private_travel_collection_items ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION private_collection_action(actor uuid,token bytea,op text,collection uuid,target uuid,payload jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE focus uuid; current_collection public.private_travel_collections;
 title_value text; kind_value text; item_value text; item_label text;
 collections_json jsonb; detail_json jsonb:=NULL;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' THEN RAISE EXCEPTION 'Require read committed'; END IF;
 PERFORM 1 FROM public.users u JOIN public.sessions s ON s.user_id=u.id
  WHERE u.id=actor AND u.role='customer' AND u.disabled_at IS NULL AND s.token_hash=token
    AND s.revoked_at IS NULL AND s.expires_at>clock_timestamp() FOR UPDATE OF u,s;
 IF NOT FOUND THEN RETURN '{"status":403}'; END IF;
 IF payload IS NULL THEN payload:='{}'::jsonb; END IF;
 IF jsonb_typeof(payload)<>'object' OR op IS NULL OR op NOT IN ('list','detail','create','rename','add','remove','archive')
  OR ((op IN ('list','create'))<>(collection IS NULL))
  OR ((op='remove')<>(target IS NOT NULL)) THEN RETURN '{"status":400}'; END IF;
 IF op NOT IN ('create','rename','add') AND payload<>'{}'::jsonb THEN RETURN '{"status":400}'; END IF;
 IF op IN ('create','rename') THEN
  IF jsonb_typeof(payload->'title') IS DISTINCT FROM 'string' OR payload-'title'<>'{}'::jsonb THEN RETURN '{"status":400}'; END IF;
  title_value:=btrim(payload->>'title');
  IF length(title_value) NOT BETWEEN 1 AND 60 OR title_value~*'[[:cntrl:]@]|https?:|www[.]|[0-9]{7,}' THEN RETURN '{"status":400}'; END IF;
 END IF;

 IF op='list' THEN focus:=NULL;
 ELSIF op='create' THEN
  IF (SELECT count(*) FROM public.private_travel_collections WHERE owner_id=actor)>=12 THEN RETURN '{"status":409}'; END IF;
  INSERT INTO public.private_travel_collections(owner_id,title) VALUES(actor,title_value) RETURNING id INTO focus;
 ELSE
  focus:=collection;
  SELECT * INTO current_collection FROM public.private_travel_collections c WHERE c.id=focus AND c.owner_id=actor FOR UPDATE;
  IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
  IF current_collection.archived_at IS NOT NULL AND op NOT IN ('detail','archive') THEN RETURN '{"status":409}'; END IF;
  IF op='detail' THEN NULL;
  ELSIF op='rename' THEN
   UPDATE public.private_travel_collections SET title=title_value WHERE id=focus AND owner_id=actor;
  ELSIF op='archive' THEN
   UPDATE public.private_travel_collections SET archived_at=coalesce(archived_at,clock_timestamp()) WHERE id=focus AND owner_id=actor;
  ELSIF op='remove' THEN
   DELETE FROM public.private_travel_collection_items WHERE id=target AND collection_id=focus;
   IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
  ELSIF op='add' THEN
   IF jsonb_typeof(payload->'kind') IS DISTINCT FROM 'string' OR jsonb_typeof(payload->'value') IS DISTINCT FROM 'string'
     OR payload-ARRAY['kind','value']<>'{}'::jsonb THEN RETURN '{"status":400}'; END IF;
   kind_value:=payload->>'kind';item_value:=payload->>'value';
   IF kind_value NOT IN ('package','destination') OR length(item_value) NOT BETWEEN 1 AND 80
     OR item_value!~'^[a-z0-9]+(-[a-z0-9]+)*$' THEN RETURN '{"status":400}'; END IF;
   IF kind_value='package' THEN
    SELECT title INTO item_label FROM public.public_catalog WHERE slug=item_value;
   ELSE
    SELECT min(place) INTO item_label FROM public.public_catalog WHERE destination=item_value;
   END IF;
   IF item_label IS NULL THEN RETURN '{"status":404}'; END IF;
   IF EXISTS(SELECT 1 FROM public.private_travel_collection_items i WHERE i.collection_id=focus AND i.kind=kind_value AND i.value=item_value) THEN NULL;
   ELSIF (SELECT count(*) FROM public.private_travel_collection_items WHERE collection_id=focus)>=24 THEN RETURN '{"status":409}';
   ELSE
    INSERT INTO public.private_travel_collection_items(collection_id,kind,value,label) VALUES(focus,kind_value,item_value,item_label);
   END IF;
  ELSE RETURN '{"status":400}'; END IF;
 END IF;
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',c.id,'title',c.title,'archived',c.archived_at IS NOT NULL,
  'itemCount',(SELECT count(*) FROM public.private_travel_collection_items i WHERE i.collection_id=c.id)) ORDER BY c.created_at DESC,c.id),'[]'::jsonb)
  INTO collections_json FROM public.private_travel_collections c WHERE c.owner_id=actor;
 IF focus IS NOT NULL THEN
  SELECT jsonb_build_object('id',c.id,'title',c.title,'archived',c.archived_at IS NOT NULL,
   'itemCount',(SELECT count(*) FROM public.private_travel_collection_items i WHERE i.collection_id=c.id),
   'items',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',i.id,'kind',i.kind,'value',i.value,'label',i.label,
    'available',CASE WHEN i.kind='package' THEN EXISTS(SELECT 1 FROM public.public_catalog WHERE slug=i.value)
       ELSE EXISTS(SELECT 1 FROM public.public_catalog WHERE destination=i.value) END) ORDER BY i.created_at,i.id),'[]'::jsonb)
    FROM public.private_travel_collection_items i WHERE i.collection_id=c.id))
   INTO detail_json FROM public.private_travel_collections c WHERE c.id=focus AND c.owner_id=actor;
 END IF;
 RETURN jsonb_build_object('status',200,'report',jsonb_build_object('collections',collections_json,'collection',detail_json));
END $$;
REVOKE ALL ON FUNCTION private_collection_action(uuid,bytea,text,uuid,uuid,jsonb) FROM PUBLIC;
