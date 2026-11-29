CREATE FUNCTION collection.music_item(p_session text,p_id bigint,p_owner boolean) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session); entry collection.items;
BEGIN
 SELECT * INTO entry FROM collection.items WHERE id=p_id AND category='muzik';
 IF NOT FOUND OR (p_owner AND entry.user_id<>actor) THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='Şarkı bulunamadı.'; END IF;
 IF NOT p_owner THEN PERFORM collection.discussion_access(actor,p_id,false); END IF;
 RETURN jsonb_build_object('id',entry.id::text,'title',entry.title,'creator',entry.creator,'album',entry.album,
   'music_release_id',entry.music_release_id,'youtube_id',entry.youtube_id,'revision',entry.revision,'own',entry.user_id=actor);
END;
$$;
CREATE FUNCTION collection.music_write(p_session text,p_id bigint,p_revision integer,p_data jsonb,p_metadata jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session); entry collection.items; result jsonb;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(actor::text,20261118));
 IF p_data IS NULL OR jsonb_typeof(p_data)<>'object' OR EXISTS(SELECT 1 FROM jsonb_object_keys(p_data) k WHERE k NOT IN ('note','rating')) THEN
   RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz kişisel bilgi.';
 END IF;
 IF p_id IS NOT NULL THEN
   SELECT * INTO entry FROM collection.items WHERE id=p_id AND user_id=actor AND category='muzik' FOR UPDATE;
   IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='Şarkı bulunamadı.'; END IF;
   IF entry.revision IS DISTINCT FROM p_revision THEN RAISE EXCEPTION USING ERRCODE='P0409',MESSAGE='Şarkı değişmiş. Listeyi yenile.'; END IF;
   entry:=jsonb_populate_record(entry,p_data);
   IF p_metadata IS NOT NULL AND (p_metadata->>'source' IS DISTINCT FROM 'youtube' OR coalesce(p_metadata->>'id','') !~ '^[A-Za-z0-9_-]{11}$') THEN
     RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz video.';
   END IF;
   UPDATE collection.items SET note=entry.note,rating=entry.rating,revision=revision+1,
     youtube_id=CASE WHEN p_metadata IS NOT NULL THEN p_metadata->>'id' ELSE youtube_id END
     WHERE id=p_id RETURNING to_jsonb(items)||jsonb_build_object('id',id::text) INTO result;
 ELSE
   IF p_metadata IS NULL OR p_metadata->>'source' NOT IN ('youtube','musicbrainz') OR p_metadata->>'source' IS NULL THEN
     RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Şarkı seç.';
   END IF;
   IF p_metadata->>'source'='youtube' AND coalesce(p_metadata->>'id','') !~ '^[A-Za-z0-9_-]{11}$' THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz video.'; END IF;
   result:=collection.write_own_item(p_session,NULL,NULL,p_data||jsonb_build_object('category','muzik','title',p_metadata->>'title','creator',p_metadata->>'creator','year',p_metadata->>'year','emoji','🎵'));
   UPDATE collection.items SET source=p_metadata->>'source',dedupe_key=NULL,
     music_recording_id=CASE WHEN p_metadata->>'source'='musicbrainz' THEN (p_metadata->>'id')::uuid END,
     music_release_id=CASE WHEN p_metadata->>'source'='musicbrainz' THEN (p_metadata->>'release_id')::uuid END,
     album=p_metadata->>'album',duration_ms=(p_metadata->>'duration_ms')::integer,
     youtube_source_id=CASE WHEN p_metadata->>'source'='youtube' THEN p_metadata->>'id' END,
     youtube_id=CASE WHEN p_metadata->>'source'='youtube' THEN p_metadata->>'id' END
     WHERE id=(result->>'id')::bigint RETURNING to_jsonb(items)||jsonb_build_object('id',id::text) INTO result;
 END IF;
 RETURN result;
END;
$$;
REVOKE ALL ON FUNCTION collection.music_item(text,bigint,boolean),collection.music_write(text,bigint,integer,jsonb,jsonb) FROM PUBLIC,collection_app;
GRANT EXECUTE ON FUNCTION collection.music_item(text,bigint,boolean),collection.music_write(text,bigint,integer,jsonb,jsonb) TO collection_app;
