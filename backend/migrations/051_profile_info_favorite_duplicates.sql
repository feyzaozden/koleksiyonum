-- Profildeki "Bilgi" penceresi: kişinin kayıt tarihi ve bakan kişiyle ne zaman arkadaş olduğu.
-- Favoriler: aynı içerik (aynı TMDB kaydı ya da aynı ad) iki ayrı kayıtla iki kez favori olamaz.
DO $$
DECLARE old text; new text;
BEGIN
 old:=pg_get_functiondef('collection.social(text,text,jsonb)'::regprocedure);
 new:=replace(old,$q$'can_view',allowed,'bio'$q$,$q$'can_view',allowed,'joined_at',(SELECT u.created_at FROM accounts.users u WHERE u.id=target),
     'friends_since',CASE WHEN rel.status='accepted' THEN rel.accepted_at END,'bio'$q$);
 IF new=old THEN RAISE EXCEPTION 'Profil sorgusu beklenen biçimde değil.'; END IF;
 EXECUTE new;
 old:=pg_get_functiondef('collection.favorites(text,text,jsonb)'::regprocedure);
 new:=replace(old,$q$ IF p_operation='add' AND entry.featured_at IS NULL THEN$q$,$q$ IF p_operation='add' AND entry.featured_at IS NULL THEN
  IF EXISTS(SELECT 1 FROM collection.items i WHERE i.user_id=actor AND i.featured_at IS NOT NULL AND i.category=entry.category
    AND CASE WHEN i.category IN ('film','dizi') AND collection.item_tmdb(i.id) IS NOT NULL AND collection.item_tmdb(entry.id) IS NOT NULL
     THEN collection.item_tmdb(i.id)=collection.item_tmdb(entry.id)
     ELSE collection.identity_part(i.title)=collection.identity_part(entry.title)
      AND collection.identity_part(i.creator)=collection.identity_part(entry.creator) END) THEN
   RAISE EXCEPTION USING ERRCODE='P0409',MESSAGE='Bu içerik zaten favorilerinde.';
  END IF;$q$);
 IF new=old THEN RAISE EXCEPTION 'Favori kuralı beklenen biçimde değil.'; END IF;
 EXECUTE new;
END; $$;
