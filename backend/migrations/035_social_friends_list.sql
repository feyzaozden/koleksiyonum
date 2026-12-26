-- Profilde "Arkadaşları" bölümü: bir kişinin arkadaş listesi, içerikleriyle aynı kuralla görünür
-- (herkese açık hesap, arkadaşları ya da kendisi). Listede bakan kişinin her biriyle ilişkisi de döner;
-- fotoğraf yalnızca bakan kişinin o fotoğrafı görme izni varsa işaretlenir.
CREATE OR REPLACE FUNCTION collection.social(p_session text,p_operation text,p_data jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session); target uuid; pr collection.profiles;
 rel collection.friendships; result jsonb; allowed boolean; lim integer; offst integer; total integer;
BEGIN
 IF p_data IS NULL OR jsonb_typeof(p_data)<>'object' THEN
   RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz işlem.';
 END IF;
 IF p_operation='privacy' THEN
   IF jsonb_typeof(p_data->'is_public') IS DISTINCT FROM 'boolean' OR jsonb_typeof(p_data->'revision') IS DISTINCT FROM 'number'
     OR EXISTS(SELECT 1 FROM jsonb_object_keys(p_data) k WHERE k NOT IN ('is_public','revision')) THEN
     RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz gizlilik ayarı.';
   END IF;
   SELECT * INTO pr FROM collection.profiles WHERE id=actor FOR UPDATE;
   IF pr.revision IS DISTINCT FROM (p_data->>'revision')::integer THEN
     RAISE EXCEPTION USING ERRCODE='P0409',MESSAGE='Profil değişmiş. Güncel profili yükle.';
   END IF;
   UPDATE collection.profiles SET is_public=(p_data->>'is_public')::boolean,revision=revision+1 WHERE id=actor;
   RETURN collection.get_own_profile(p_session);
 END IF;
 IF p_operation IN ('search','connections') THEN
   IF p_operation='search' AND length(btrim(coalesce(p_data->>'q',''))) NOT BETWEEN 2 AND 30 THEN
     RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Aramak için 2–30 karakter yaz.';
   END IF;
   offst:=coalesce((p_data->>'offset')::integer,0);
   IF offst NOT BETWEEN 0 AND 100000 THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz sayfa.'; END IF;
   SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO result FROM (
     SELECT p.id,p.username,p.display_name,p.is_public,
       CASE WHEN f.status='accepted' THEN 'accepted' WHEN f.requester_id=actor THEN 'outgoing'
         WHEN f.recipient_id=actor THEN 'incoming' ELSE 'none' END AS relationship
     FROM collection.profiles p JOIN accounts.users u ON u.id=p.id
     LEFT JOIN collection.friendships f ON least(f.requester_id,f.recipient_id)=least(actor,p.id)
       AND greatest(f.requester_id,f.recipient_id)=greatest(actor,p.id)
     WHERE p.id<>actor AND u.disabled_at IS NULL AND u.email_verified_at IS NOT NULL
       AND ((p_operation='connections' AND f.id IS NOT NULL) OR
         (p_operation='search' AND strpos(p.username,lower(btrim(p_data->>'q')))>0))
     ORDER BY p.username LIMIT 30 OFFSET offst
   ) q;
   RETURN jsonb_build_object('people',result);
 END IF;
 target:=(p_data->>'user_id')::uuid;
 IF p_operation IN ('request','accept','remove') THEN
   IF target=actor THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Kendini arkadaş ekleyemezsin.'; END IF;
   PERFORM pg_advisory_xact_lock(hashtextextended(least(actor,target)::text||greatest(actor,target)::text,20261120));
   SELECT p.* INTO pr FROM collection.profiles p JOIN accounts.users u ON u.id=p.id
     WHERE p.id=target AND u.disabled_at IS NULL AND u.email_verified_at IS NOT NULL FOR UPDATE OF p;
 ELSE
   SELECT p.* INTO pr FROM collection.profiles p JOIN accounts.users u ON u.id=p.id
     WHERE p.id=target AND u.disabled_at IS NULL AND u.email_verified_at IS NOT NULL;
 END IF;
 IF pr.id IS NULL THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='Profil bulunamadı.'; END IF;
 SELECT * INTO rel FROM collection.friendships WHERE least(requester_id,recipient_id)=least(actor,target)
   AND greatest(requester_id,recipient_id)=greatest(actor,target);
 IF p_operation='request' THEN
   IF rel.id IS NULL THEN
     INSERT INTO collection.friendships(requester_id,recipient_id,status,accepted_at)
       VALUES(actor,target,CASE WHEN pr.is_public THEN 'accepted' ELSE 'pending' END,CASE WHEN pr.is_public THEN now() END);
   ELSIF rel.status='pending' AND rel.recipient_id=actor THEN
     UPDATE collection.friendships SET status='accepted',accepted_at=now() WHERE id=rel.id;
   END IF;
   RETURN jsonb_build_object('ok',true);
 ELSIF p_operation='accept' THEN
   IF rel.id IS NULL OR rel.recipient_id<>actor OR rel.status<>'pending' THEN
     RAISE EXCEPTION USING ERRCODE='P0409',MESSAGE='Kabul edilecek istek bulunamadı.';
   END IF;
   UPDATE collection.friendships SET status='accepted',accepted_at=now() WHERE id=rel.id;
   RETURN jsonb_build_object('ok',true);
 ELSIF p_operation='remove' THEN
   DELETE FROM collection.friendships WHERE id=rel.id;
   RETURN jsonb_build_object('ok',true);
 END IF;
 allowed:=target=actor OR pr.is_public OR coalesce(rel.status='accepted',false);
 IF p_operation='profile' THEN
   RETURN jsonb_build_object('id',pr.id,'username',pr.username,'display_name',pr.display_name,'is_public',pr.is_public,
     'can_view',allowed,'bio',CASE WHEN allowed THEN pr.bio ELSE NULL END,
     'has_photo',allowed AND EXISTS(SELECT 1 FROM collection.profile_photos WHERE user_id=target));
 ELSIF p_operation='items' THEN
   IF NOT allowed THEN RAISE EXCEPTION USING ERRCODE='P0403',MESSAGE='Bu hesap gizli. İçerikleri görmek için arkadaş olmalısın.'; END IF;
   lim:=coalesce((p_data->>'limit')::integer,30); offst:=coalesce((p_data->>'offset')::integer,0);
   IF lim NOT BETWEEN 1 AND 50 OR offst NOT BETWEEN 0 AND 100000 THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz sayfa.'; END IF;
   SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO result FROM (
     SELECT id::text,category,title,creator,year,status,note,rating,poster_path,progress,start_date,end_date,added_at,
       source,source_id,music_recording_id,music_release_id,youtube_id,youtube_source_id,album
     FROM collection.items WHERE user_id=target ORDER BY added_at DESC,id DESC LIMIT lim OFFSET offst
   ) q;
   RETURN jsonb_build_object('items',result);
 ELSIF p_operation='friends' THEN
   -- Arkadaş listesi, içeriklerle aynı kurala uyar: herkese açık hesap, arkadaş ya da kendisi görür.
   IF NOT allowed THEN RAISE EXCEPTION USING ERRCODE='P0403',MESSAGE='Bu hesap gizli. Arkadaşlarını görmek için arkadaş olmalısın.'; END IF;
   offst:=coalesce((p_data->>'offset')::integer,0);
   IF offst NOT BETWEEN 0 AND 100000 THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz sayfa.'; END IF;
   SELECT count(*) INTO total FROM collection.friendships f JOIN accounts.users u
     ON u.id=CASE WHEN f.requester_id=target THEN f.recipient_id ELSE f.requester_id END
     WHERE f.status='accepted' AND target IN (f.requester_id,f.recipient_id) AND u.disabled_at IS NULL AND u.email_verified_at IS NOT NULL;
   SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO result FROM (
     SELECT p.id,p.username,p.display_name,p.is_public,
       CASE WHEN p.id=actor THEN 'me' WHEN mf.status='accepted' THEN 'accepted' WHEN mf.requester_id=actor THEN 'outgoing'
         WHEN mf.recipient_id=actor THEN 'incoming' ELSE 'none' END AS relationship,
       (p.id=actor OR p.is_public OR coalesce(mf.status='accepted',false))
         AND EXISTS(SELECT 1 FROM collection.profile_photos ph WHERE ph.user_id=p.id) AS has_photo
     FROM collection.friendships f
     JOIN collection.profiles p ON p.id=CASE WHEN f.requester_id=target THEN f.recipient_id ELSE f.requester_id END
     JOIN accounts.users u ON u.id=p.id
     LEFT JOIN collection.friendships mf ON least(mf.requester_id,mf.recipient_id)=least(actor,p.id)
       AND greatest(mf.requester_id,mf.recipient_id)=greatest(actor,p.id)
     WHERE f.status='accepted' AND target IN (f.requester_id,f.recipient_id) AND u.disabled_at IS NULL AND u.email_verified_at IS NOT NULL
     ORDER BY p.id=actor DESC,lower(coalesce(p.display_name,p.username)),p.username LIMIT 30 OFFSET offst
   ) q;
   RETURN jsonb_build_object('people',result,'total',total);
 END IF;
 RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz işlem.';
END;
$$;
