CREATE TABLE collection.playlists (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 owner_id uuid NOT NULL REFERENCES collection.profiles(id) ON DELETE CASCADE,
 name text NOT NULL CHECK(length(btrim(name)) BETWEEN 1 AND 100),
 description text NOT NULL DEFAULT '' CHECK(length(description)<=1000),
 image bytea CHECK(octet_length(image)<=524288),
 revision integer NOT NULL DEFAULT 1,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON collection.playlists(owner_id,id);
CREATE TABLE collection.playlist_items (
 playlist_id bigint NOT NULL REFERENCES collection.playlists(id) ON DELETE CASCADE,
 item_id bigint NOT NULL REFERENCES collection.items(id) ON DELETE CASCADE,
 position bigint GENERATED ALWAYS AS IDENTITY,
 PRIMARY KEY(playlist_id,item_id)
);
ALTER TABLE collection.playlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE collection.playlist_items ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON collection.playlists,collection.playlist_items FROM PUBLIC,collection_app;

CREATE FUNCTION collection.playlist_access(actor uuid, target uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE visible boolean;
BEGIN
 SELECT p.is_public INTO visible FROM collection.profiles p JOIN accounts.users u ON u.id=p.id
 WHERE p.id=target AND u.disabled_at IS NULL AND u.email_verified_at IS NOT NULL FOR SHARE OF p;
 IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='Profil bulunamadı.'; END IF;
 IF actor=target OR visible THEN RETURN; END IF;
 PERFORM 1 FROM collection.friendships WHERE status='accepted'
 AND least(requester_id,recipient_id)=least(actor,target) AND greatest(requester_id,recipient_id)=greatest(actor,target) FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0403',MESSAGE='Bu hesabın listelerini görmek için arkadaş olmalısın.'; END IF;
END; $$;
REVOKE ALL ON FUNCTION collection.playlist_access(uuid,uuid) FROM PUBLIC,collection_app;

CREATE FUNCTION collection.playlists(p_session text,op text,d jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session); target uuid; p collection.playlists;
 result jsonb; total integer; offst integer; song collection.items;
BEGIN
 IF op='create' THEN
  PERFORM pg_advisory_xact_lock(hashtextextended(actor::text,20261129));
  IF (SELECT count(*) FROM collection.playlists WHERE owner_id=actor)>=100 THEN
   RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='En fazla 100 çalma listesi oluşturabilirsin.'; END IF;
  INSERT INTO collection.playlists(owner_id,name,description) VALUES(actor,btrim(d->>'name'),coalesce(d->>'description','')) RETURNING * INTO p;
 ELSIF op IN ('list','songs') THEN
  target:=coalesce((d->>'user_id')::uuid,actor);
  PERFORM collection.playlist_access(actor,target);
  IF op='list' THEN
   SELECT coalesce(jsonb_agg(q ORDER BY q.id::bigint),'[]') INTO result FROM (
    SELECT l.id::text,l.name,l.description,l.revision,l.image IS NOT NULL AS has_cover,
     (SELECT count(*) FROM collection.playlist_items x WHERE x.playlist_id=l.id) AS song_count
    FROM collection.playlists l WHERE l.owner_id=target
   ) q;
   RETURN jsonb_build_object('playlists',result,'own',actor=target);
  END IF;
  offst:=coalesce((d->>'offset')::integer,0);
  IF offst NOT BETWEEN 0 AND 1000000 THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz sayfa.'; END IF;
  SELECT count(*) INTO total FROM collection.items WHERE user_id=target AND category='muzik';
  SELECT coalesce(jsonb_agg(q),'[]') INTO result FROM (
   SELECT i.*,i.id::text AS id_text FROM collection.items i WHERE user_id=target AND category='muzik' ORDER BY added_at DESC,id DESC LIMIT 100 OFFSET offst
  ) q;
  RETURN jsonb_build_object('items',result,'total',total,'own',actor=target);
 ELSE
  SELECT * INTO p FROM collection.playlists WHERE id=(d->>'id')::bigint FOR UPDATE;
  IF p.id IS NULL THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='Liste bulunamadı.'; END IF;
  IF op='get' THEN
   PERFORM collection.playlist_access(actor,p.owner_id);
   SELECT coalesce(jsonb_agg(q ORDER BY q.list_position),'[]') INTO result FROM (
    SELECT i.*,i.id::text AS id_text,x.position AS list_position FROM collection.playlist_items x JOIN collection.items i ON i.id=x.item_id
    WHERE x.playlist_id=p.id AND i.user_id=p.owner_id AND i.category='muzik'
   ) q;
   RETURN jsonb_build_object('playlist',(to_jsonb(p)-'image')||jsonb_build_object('id',p.id::text,'has_cover',p.image IS NOT NULL),'items',result,'own',actor=p.owner_id);
  END IF;
  IF p.owner_id<>actor THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='Liste bulunamadı.'; END IF;
  IF p.revision IS DISTINCT FROM (d->>'revision')::integer THEN RAISE EXCEPTION USING ERRCODE='P0409',MESSAGE='Liste değişmiş. Yenileyip tekrar dene.'; END IF;
  IF op='delete' THEN DELETE FROM collection.playlists WHERE id=p.id; RETURN '{"ok":true}';
  ELSIF op='edit' THEN UPDATE collection.playlists SET name=btrim(d->>'name'),description=coalesce(d->>'description','') WHERE id=p.id;
  ELSIF op='add' THEN
   SELECT * INTO song FROM collection.items WHERE id=(d->>'item_id')::bigint AND user_id=actor AND category='muzik' FOR SHARE;
   IF song.id IS NULL THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='Kendi listenden bir şarkı seç.'; END IF;
   IF NOT EXISTS(SELECT 1 FROM collection.playlist_items WHERE playlist_id=p.id AND item_id=song.id) THEN
    IF (SELECT count(*) FROM collection.playlist_items WHERE playlist_id=p.id)>=1000 THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Bir listeye en fazla 1000 şarkı eklenebilir.'; END IF;
    INSERT INTO collection.playlist_items(playlist_id,item_id) VALUES(p.id,song.id);
   END IF;
  ELSIF op='remove' THEN DELETE FROM collection.playlist_items WHERE playlist_id=p.id AND item_id=(d->>'item_id')::bigint;
  ELSE RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz işlem.';
  END IF;
  UPDATE collection.playlists SET revision=revision+1 WHERE id=p.id RETURNING * INTO p;
 END IF;
 RETURN jsonb_build_object('playlist',(to_jsonb(p)-'image')||jsonb_build_object('id',p.id::text,'has_cover',p.image IS NOT NULL));
END; $$;
REVOKE ALL ON FUNCTION collection.playlists(text,text,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION collection.playlists(text,text,jsonb) TO collection_app;

CREATE FUNCTION collection.playlist_cover(p_session text,p_id bigint,p_write boolean DEFAULT false,p_revision integer DEFAULT NULL,p_image bytea DEFAULT NULL) RETURNS bytea
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session); p collection.playlists;
BEGIN
 SELECT * INTO p FROM collection.playlists WHERE id=p_id FOR UPDATE;
 IF p.id IS NULL THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='Liste bulunamadı.'; END IF;
 IF NOT p_write THEN PERFORM collection.playlist_access(actor,p.owner_id); RETURN p.image; END IF;
 IF p.owner_id<>actor THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='Liste bulunamadı.'; END IF;
 IF p.revision IS DISTINCT FROM p_revision THEN RAISE EXCEPTION USING ERRCODE='P0409',MESSAGE='Liste değişmiş. Yenileyip tekrar dene.'; END IF;
 UPDATE collection.playlists SET image=p_image,revision=revision+1 WHERE id=p.id;
 RETURN NULL;
END; $$;
REVOKE ALL ON FUNCTION collection.playlist_cover(text,bigint,boolean,integer,bytea) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION collection.playlist_cover(text,bigint,boolean,integer,bytea) TO collection_app;
