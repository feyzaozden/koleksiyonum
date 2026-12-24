-- Afişi olmayan TMDB film/dizisi de (ör. eski siteden afişsiz taşınanlar) yeniden katalog kaydına bağlanabilir.
-- Elle eklenenler için davranış aynıdır; afişi olan katalog kayıtları yine bağlanamaz.
CREATE OR REPLACE FUNCTION collection.link_catalog_item(p_session text,p_id bigint,p_revision integer,p_catalog jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid := collection.require_actor(p_session); old_item collection.items; result jsonb;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(actor::text,20261118));
  SELECT * INTO old_item FROM collection.items WHERE id=p_id AND user_id=actor FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='İçerik bulunamadı.'; END IF;
  IF old_item.revision IS DISTINCT FROM p_revision THEN RAISE EXCEPTION USING ERRCODE='P0409',MESSAGE='Kayıt değişmiş. Listeyi yenileyip tekrar dene.'; END IF;
  IF old_item.category NOT IN ('film','dizi') OR
    (old_item.source IS NOT NULL AND NOT (old_item.source='tmdb' AND coalesce(old_item.poster_path,'') !~ '^/[a-zA-Z0-9_-]+\.(jpg|png|webp)$')) OR old_item.music_recording_id IS NOT NULL OR old_item.youtube_source_id IS NOT NULL THEN
    RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Bu içerik kataloğa bağlanamaz.';
  END IF;
  IF p_catalog IS NULL OR jsonb_typeof(p_catalog)<>'object' OR p_catalog->>'category' IS DISTINCT FROM old_item.category OR
    coalesce(p_catalog->>'id','') !~ '^[1-9][0-9]{0,9}$' OR
    (p_catalog->>'poster_path' IS NOT NULL AND p_catalog->>'poster_path' !~ '^/[a-zA-Z0-9_-]+\.(jpg|png|webp)$') THEN
    RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Katalog bilgisi geçersiz.';
  END IF;
  UPDATE collection.items SET source='tmdb',source_id=(p_catalog->>'id')::bigint,poster_path=p_catalog->>'poster_path',
    title=p_catalog->>'title',creator=p_catalog->>'creator',year=nullif(p_catalog->>'year',''),dedupe_key=NULL,revision=revision+1
    WHERE id=p_id AND user_id=actor RETURNING to_jsonb(items)||jsonb_build_object('id',id::text) INTO result;
  RETURN result;
END;
$$;
