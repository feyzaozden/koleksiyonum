-- Favorites reference existing items. No copies, category quotas or live imports.
CREATE FUNCTION collection.favorites(p_session text,p_operation text,p_data jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session); target uuid; entry collection.items; result jsonb;
BEGIN
 IF p_operation='list' THEN
  target:=coalesce((p_data->>'user_id')::uuid,actor);
  -- Same profile visibility policy as playlists, including verified account status.
  PERFORM collection.playlist_access(actor,target);
  SELECT coalesce(jsonb_agg(q.item ORDER BY q.featured_at,q.id),'[]'::jsonb) INTO result FROM (
   SELECT i.id,i.featured_at,jsonb_build_object('id',i.id::text,'category',i.category,'title',i.title,
    'creator',i.creator,'year',i.year,'note',i.note,'rating',i.rating,'emoji',i.emoji,
    'poster_path',i.poster_path,'music_release_id',i.music_release_id,'youtube_id',i.youtube_id,
    'start_date',i.start_date,'end_date',i.end_date,'featured_at',i.featured_at) AS item
   FROM collection.items i WHERE user_id=target AND featured_at IS NOT NULL
   ORDER BY featured_at,id LIMIT 4
  ) q;
  RETURN jsonb_build_object('items',result);
 END IF;
 IF p_operation NOT IN ('add','remove') THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz işlem.'; END IF;
 -- Serialize all favorite decisions for this owner, even across separate requests/tabs.
 PERFORM pg_advisory_xact_lock(hashtextextended(actor::text,20261118));
 SELECT * INTO entry FROM collection.items WHERE id=(p_data->>'item_id')::bigint AND user_id=actor FOR UPDATE;
 IF entry.id IS NULL THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='İçerik bulunamadı.'; END IF;
 IF p_operation='add' AND entry.featured_at IS NULL THEN
  IF (SELECT count(*) FROM collection.items WHERE user_id=actor AND featured_at IS NOT NULL)>=4 THEN
   RAISE EXCEPTION USING ERRCODE='P0409',MESSAGE='En fazla dört favori seçebilirsin. Önce birini favorilerden çıkar.';
  END IF;
  UPDATE collection.items SET featured_at=clock_timestamp(),revision=revision+1 WHERE id=entry.id RETURNING * INTO entry;
 ELSIF p_operation='remove' AND entry.featured_at IS NOT NULL THEN
  UPDATE collection.items SET featured_at=NULL,revision=revision+1 WHERE id=entry.id RETURNING * INTO entry;
 END IF;
 RETURN jsonb_build_object('item',to_jsonb(entry)||jsonb_build_object('id',entry.id::text));
END; $$;
REVOKE ALL ON FUNCTION collection.favorites(text,text,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION collection.favorites(text,text,jsonb) TO collection_app;
