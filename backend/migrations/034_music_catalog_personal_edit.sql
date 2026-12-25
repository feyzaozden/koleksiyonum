-- Katalogdan eklenen şarkılarda (YouTube, MusicBrainz) not ve puan düzenlenebilir.
-- Önceden yalnızca TMDB filmleri/dizileri için kişisel alan düzenleme yolu vardı; şarkılar
-- "Katalog içerikleri için ayrı düzenleme akışı gerekli." hatasına düşüyordu.
-- Başlık, sanatçı, yıl ve kategori katalogdan gelir ve yine değiştirilemez.
CREATE OR REPLACE FUNCTION collection.write_own_item(p_session text,p_id bigint,p_revision integer,p_data jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid := collection.require_actor(p_session); old_item collection.items; result jsonb; target bigint; personal jsonb;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(actor::text,20261118));
  IF p_data IS NULL OR jsonb_typeof(p_data)<>'object' THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz içerik.'; END IF;
  IF p_id IS NOT NULL THEN
    SELECT * INTO old_item FROM collection.items WHERE id=p_id AND user_id=actor FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='İçerik bulunamadı.'; END IF;
    IF old_item.revision IS DISTINCT FROM p_revision THEN RAISE EXCEPTION USING ERRCODE='P0409',MESSAGE='Kayıt değişmiş. Listeyi yenileyip tekrar dene.'; END IF;
  END IF;
  IF old_item.source='tmdb' OR (old_item.category='muzik' AND (old_item.source IS NOT NULL OR old_item.music_recording_id IS NOT NULL OR old_item.youtube_source_id IS NOT NULL)) THEN
    personal:=p_data-'progress';
    -- The form may repeat immutable metadata, but cannot change it.
    IF EXISTS(SELECT 1 FROM jsonb_each(personal) e WHERE
      (e.key IN ('title','creator','year','category') AND e.value IS DISTINCT FROM to_jsonb(old_item)->e.key) OR
      e.key NOT IN ('title','creator','year','category','status','note','start_date','end_date','rating')) THEN
      RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Katalog bilgileri değiştirilemez.';
    END IF;
    IF personal ? 'rating' AND jsonb_typeof(personal->'rating') NOT IN ('number','null') THEN
      RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Puan sayı olmalı.';
    END IF;
    old_item:=jsonb_populate_record(old_item,personal);
    -- Şarkının durumu hep "bekliyor"dur (dinleme durumu tutulmaz).
    IF old_item.category='muzik' THEN old_item.status:='bekliyor'; END IF;
    UPDATE collection.items SET status=old_item.status,note=old_item.note,start_date=old_item.start_date,
      end_date=old_item.end_date,rating=old_item.rating,revision=revision+1
      WHERE id=p_id AND user_id=actor RETURNING to_jsonb(items)||jsonb_build_object('id',id::text) INTO result;
  ELSE
    result:=collection.write_manual_internal(p_session,p_id,p_revision,p_data-'progress');
  END IF;
  target:=(result->>'id')::bigint;
  IF p_data ? 'progress' THEN
    UPDATE collection.items SET progress=p_data->'progress' WHERE id=target AND user_id=actor
      RETURNING to_jsonb(items)||jsonb_build_object('id',id::text) INTO result;
  END IF;
  RETURN result;
END;
$$;
REVOKE ALL ON FUNCTION collection.write_own_item(text,bigint,integer,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION collection.write_own_item(text,bigint,integer,jsonb) TO collection_app;
