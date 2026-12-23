-- Elle eklenmiş film/diziyi sonradan TMDB kaydına bağlar ve kitaplara Open Library kapağı ekler.
-- Kişisel alanlar (durum, not, puan, tarihler, ilerleme), beğeniler ve yorumlar korunur.

-- Film/dizi: başlık, yönetmen, yıl ve poster sunucunun TMDB'den aldığı kayıttan gelir; içerik bundan sonra katalog içeriğidir.
CREATE FUNCTION collection.link_catalog_item(p_session text,p_id bigint,p_revision integer,p_catalog jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid := collection.require_actor(p_session); old_item collection.items; result jsonb;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(actor::text,20261118));
  SELECT * INTO old_item FROM collection.items WHERE id=p_id AND user_id=actor FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='İçerik bulunamadı.'; END IF;
  IF old_item.revision IS DISTINCT FROM p_revision THEN RAISE EXCEPTION USING ERRCODE='P0409',MESSAGE='Kayıt değişmiş. Listeyi yenileyip tekrar dene.'; END IF;
  IF old_item.category NOT IN ('film','dizi') OR old_item.source IS NOT NULL OR old_item.music_recording_id IS NOT NULL OR old_item.youtube_source_id IS NOT NULL THEN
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

-- Kitap: kapak, Open Library kapak numarasıdır ("/<numara>.jpg"); NULL kapağı kaldırır. Başlık ve yazar elle düzenlenebilir kalır.
CREATE FUNCTION collection.set_book_cover(p_session text,p_id bigint,p_revision integer,p_cover text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid := collection.require_actor(p_session); old_item collection.items; result jsonb;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(actor::text,20261118));
  SELECT * INTO old_item FROM collection.items WHERE id=p_id AND user_id=actor FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='İçerik bulunamadı.'; END IF;
  IF old_item.revision IS DISTINCT FROM p_revision THEN RAISE EXCEPTION USING ERRCODE='P0409',MESSAGE='Kayıt değişmiş. Listeyi yenileyip tekrar dene.'; END IF;
  IF old_item.category<>'kitap' THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Kapak yalnızca kitaplara eklenir.'; END IF;
  IF p_cover IS NOT NULL AND p_cover !~ '^/[1-9][0-9]{0,11}\.jpg$' THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Kapak bilgisi geçersiz.'; END IF;
  UPDATE collection.items SET poster_path=p_cover,revision=revision+1
    WHERE id=p_id AND user_id=actor RETURNING to_jsonb(items)||jsonb_build_object('id',id::text) INTO result;
  RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION collection.link_catalog_item(text,bigint,integer,jsonb),collection.set_book_cover(text,bigint,integer,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION collection.link_catalog_item(text,bigint,integer,jsonb),collection.set_book_cover(text,bigint,integer,text) TO collection_app;
