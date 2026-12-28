-- Kişi kendi hesabını şifresiyle siler. Başkalarının içeriklerindeki yorumları "Silinmiş hesap" adıyla kalır.
-- Dönen değer: 'ok', 'admin' (yönetici hesabı buradan silinemez) veya 'stale' (oturum ya da şifre bu arada değişmiş).
CREATE FUNCTION accounts.delete_own_account(p_session text,p_expected_hash text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid;
BEGIN
 SELECT user_id INTO actor FROM accounts.sessions WHERE token_hash=p_session AND expires_at>now();
 IF actor IS NULL THEN RETURN 'stale'; END IF;
 -- Giriş ve şifre değiştirmeyle aynı kilit sırası.
 PERFORM pg_advisory_xact_lock(hashtextextended(actor::text,20261116));
 PERFORM 1 FROM accounts.users WHERE id=actor AND password_hash=p_expected_hash AND disabled_at IS NULL AND email_verified_at IS NOT NULL FOR UPDATE;
 IF NOT FOUND THEN RETURN 'stale'; END IF;
 PERFORM 1 FROM accounts.sessions WHERE token_hash=p_session AND user_id=actor AND expires_at>now();
 IF NOT FOUND THEN RETURN 'stale'; END IF;
 IF EXISTS(SELECT 1 FROM collection.admins WHERE user_id=actor) THEN RETURN 'admin'; END IF;
 PERFORM set_config('collection.audit_actor','',true);
 DELETE FROM accounts.users WHERE id=actor;
 RETURN 'ok';
END; $$;

-- E-postası 7 gün içinde doğrulanmayan kayıtlar silinir; kullanıcı adı ve e-posta yeniden kullanılabilir.
-- İçeriği, arkadaşlığı, geçerli doğrulama bağlantısı olan veya durdurulmuş hesaba dokunulmaz.
CREATE FUNCTION accounts.purge_unverified() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE n integer;
BEGIN
 DELETE FROM accounts.users u WHERE u.email_verified_at IS NULL AND u.disabled_at IS NULL AND u.created_at<now()-interval '7 days'
  AND NOT EXISTS(SELECT 1 FROM accounts.action_tokens a WHERE a.user_id=u.id AND a.expires_at>now())
  AND NOT EXISTS(SELECT 1 FROM collection.items i WHERE i.user_id=u.id)
  AND NOT EXISTS(SELECT 1 FROM collection.friendships f WHERE u.id IN (f.requester_id,f.recipient_id))
  AND NOT EXISTS(SELECT 1 FROM collection.comments c WHERE c.author_id=u.id)
  AND NOT EXISTS(SELECT 1 FROM collection.admins m WHERE m.user_id=u.id);
 GET DIAGNOSTICS n=ROW_COUNT;
 RETURN n;
END; $$;
REVOKE ALL ON FUNCTION accounts.delete_own_account(text,text),accounts.purge_unverified() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION accounts.delete_own_account(text,text),accounts.purge_unverified() TO collection_app;

-- Yönetici: en az iki kişinin bitirdiği film, dizi ve kitaplar. Film ve diziler TMDB kaydıyla eşleşir; elle eklenenler
-- ve kitaplar başlıkla. Gizli hesaplar (yöneticinin arkadaşı değilse) adsız sayılır.
CREATE FUNCTION collection.shared_items(p_session text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session); result jsonb;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM collection.admins WHERE user_id=actor) THEN RAISE EXCEPTION USING ERRCODE='P0403',MESSAGE='Bu işlem için yetkin yok.'; END IF;
 WITH done AS (
  SELECT i.id,i.user_id,i.category,i.title,i.rating,collection.identity_part(i.title) AS name,
   CASE WHEN i.source='tmdb' THEN i.source_id END AS tmdb
  FROM collection.items i JOIN accounts.users u ON u.id=i.user_id
  WHERE i.status='bitti' AND i.category IN ('film','dizi','kitap') AND u.disabled_at IS NULL AND u.email_verified_at IS NOT NULL
 ), known AS (
  -- Elle eklenen bir başlık, aynı adlı tek bir TMDB kaydı varsa ona bağlanır.
  SELECT category,name,min(tmdb) AS tmdb FROM done WHERE tmdb IS NOT NULL GROUP BY category,name HAVING count(DISTINCT tmdb)=1
 ), keyed AS (
  SELECT d.*,coalesce('t'||coalesce(d.tmdb,k.tmdb),'n'||d.name) AS key
  FROM done d LEFT JOIN known k ON d.tmdb IS NULL AND k.category=d.category AND k.name=d.name
 ), people AS (
  SELECT DISTINCT ON (k.category,k.key,k.user_id) k.category,k.key,k.user_id,k.title,k.rating,p.username,
   p.id=actor OR p.is_public OR EXISTS(SELECT 1 FROM collection.friendships f WHERE f.status='accepted'
    AND least(f.requester_id,f.recipient_id)=least(actor,p.id) AND greatest(f.requester_id,f.recipient_id)=greatest(actor,p.id)) AS visible
  FROM keyed k JOIN collection.profiles p ON p.id=k.user_id ORDER BY k.category,k.key,k.user_id,k.rating DESC NULLS LAST,k.id
 ), grouped AS (
  SELECT category,key,min(title) AS title,count(*) AS total,count(*) FILTER (WHERE NOT visible) AS hidden,
   coalesce(jsonb_agg(jsonb_build_object('username',username,'rating',rating) ORDER BY username) FILTER (WHERE visible),'[]'::jsonb) AS people
  FROM people GROUP BY category,key HAVING count(*)>1
 )
 SELECT coalesce(jsonb_agg(jsonb_build_object('key',q.category||':'||q.key,'category',q.category,'title',q.title,'total',q.total,'hidden',q.hidden,'people',q.people)
  ORDER BY q.total DESC,q.title,q.key),'[]'::jsonb) INTO result
 FROM (SELECT * FROM grouped ORDER BY total DESC,title,key LIMIT 300) q;
 RETURN jsonb_build_object('entries',result);
END; $$;
REVOKE ALL ON FUNCTION collection.shared_items(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION collection.shared_items(text) TO collection_app;
