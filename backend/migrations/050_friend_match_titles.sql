-- Aynı film iki kişide farklı dilde/adla kayıtlı olabilir ("Toy Story 5" / "Oyuncak Hikâyesi 5"). Elle eklenen film ve dizilerin
-- TMDB numarası arka planda bulunup burada saklanır; kişinin kendi kaydı (başlık, yıl, afiş) değişmez.
CREATE TABLE collection.catalog_matches (
  item_id bigint PRIMARY KEY REFERENCES collection.items(id) ON DELETE CASCADE,
  category text NOT NULL, title text NOT NULL, year text, tmdb bigint, checked_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON collection.catalog_matches FROM PUBLIC;

-- Başlık, tür ya da yıl sonradan değiştiyse eski eşleşme sayılmaz; yeniden aranır.
CREATE FUNCTION collection.item_tmdb(p_id bigint) RETURNS bigint
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT CASE WHEN i.source='tmdb' THEN i.source_id ELSE m.tmdb END FROM collection.items i
 LEFT JOIN collection.catalog_matches m ON m.item_id=i.id AND m.category=i.category AND m.title=i.title AND m.year IS NOT DISTINCT FROM i.year
 WHERE i.id=p_id;
$$;
CREATE FUNCTION collection.catalog_match_queue(p_limit integer) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]') FROM (SELECT i.id::text AS id,i.category,i.title,i.year FROM collection.items i
  LEFT JOIN collection.catalog_matches m ON m.item_id=i.id AND m.category=i.category AND m.title=i.title AND m.year IS NOT DISTINCT FROM i.year
  WHERE i.category IN ('film','dizi') AND i.source IS DISTINCT FROM 'tmdb'
   AND (m.item_id IS NULL OR (m.tmdb IS NULL AND m.checked_at<now()-interval '30 days'))
  ORDER BY i.id LIMIT least(greatest(p_limit,1),200)) q;
$$;
CREATE FUNCTION collection.save_catalog_match(p_id bigint,p_category text,p_title text,p_year text,p_tmdb bigint) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$
 INSERT INTO collection.catalog_matches(item_id,category,title,year,tmdb)
 SELECT i.id,p_category,p_title,p_year,p_tmdb FROM collection.items i WHERE i.id=p_id
 ON CONFLICT(item_id) DO UPDATE SET category=excluded.category,title=excluded.title,year=excluded.year,tmdb=excluded.tmdb,checked_at=now();
$$;
REVOKE ALL ON FUNCTION collection.item_tmdb(bigint),collection.catalog_match_queue(integer),collection.save_catalog_match(bigint,text,text,text,bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION collection.catalog_match_queue(integer),collection.save_catalog_match(bigint,text,text,text,bigint) TO collection_app;

-- Yöneticinin "Ortak içerikler" listesi ve Claude bağlantısı da aynı eşleşmeyi kullansın.
DO $$
DECLARE f regprocedure; old text; new text;
BEGIN
 FOREACH f IN ARRAY ARRAY['collection.shared_items(text)','collection.claude_items(uuid)']::regprocedure[] LOOP
  old:=pg_get_functiondef(f); new:=replace(old,$q$CASE WHEN i.source='tmdb' THEN i.source_id END$q$,'collection.item_tmdb(i.id)');
  IF new=old THEN RAISE EXCEPTION 'Beklenen eşleştirme kuralı bulunamadı: %',f; END IF;
  EXECUTE new;
 END LOOP;
END; $$;

-- Zevk uyumu: TMDB numaraları biliniyorsa yalnızca numara; değilse ad (filmde yıl da en çok 2 yıl farklı olabilir, yeniden çekimler karışmasın).
-- Birinde hâlâ "izlenecek/okunacak" duran içerik ortak sayısına girmez, listede ayrı gösterilir. Yüzde en az 3 ortak puanla çıkar.
CREATE OR REPLACE FUNCTION collection.friend_match(p_session text,p_user uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session); since timestamptz; result jsonb;
BEGIN
 SELECT f.accepted_at INTO since FROM collection.friendships f JOIN accounts.users u ON u.id=p_user
  WHERE f.status='accepted' AND p_user<>actor AND u.disabled_at IS NULL AND u.email_verified_at IS NOT NULL
   AND least(f.requester_id,f.recipient_id)=least(actor,p_user) AND greatest(f.requester_id,f.recipient_id)=greatest(actor,p_user);
 IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0403',MESSAGE='Bu bilgi yalnızca arkadaşlara açık.'; END IF;
 WITH base AS MATERIALIZED (
  SELECT i.id,i.user_id,i.category,i.rating,i.status,CASE WHEN i.year ~ '^[0-9]{4}$' THEN i.year::integer END AS year,
   CASE WHEN i.category IN ('film','dizi') THEN collection.item_tmdb(i.id) END AS tmdb,
   collection.identity_part(i.title)||CASE WHEN i.category='muzik' THEN '|'||collection.identity_part(i.creator) ELSE '' END AS name
  FROM collection.items i WHERE i.user_id IN (actor,p_user)
 ), pairs AS (
  SELECT m.id AS my_id,y.id,y.category,m.rating AS mine,y.rating AS theirs,m.status AS my_status,y.status AS their_status,
   CASE WHEN m.tmdb=y.tmdb THEN 0 ELSE 1 END AS weak,coalesce(abs(m.year-y.year),9) AS years
  FROM base m JOIN base y ON y.category=m.category AND m.user_id=actor AND y.user_id=p_user
   AND CASE WHEN m.tmdb IS NOT NULL AND y.tmdb IS NOT NULL THEN m.tmdb=y.tmdb
    ELSE m.name=y.name AND (m.category<>'film' OR coalesce(abs(m.year-y.year),0)<=2) END
 ), mine_once AS (
  SELECT DISTINCT ON (my_id) * FROM pairs ORDER BY my_id,weak,years,theirs DESC NULLS LAST,id
 ), shared AS (
  SELECT DISTINCT ON (id) *,abs(mine-theirs) AS gap,
   category<>'muzik' AND 'bekliyor' IN (my_status,their_status) AND (mine IS NULL OR theirs IS NULL) AS waiting
  FROM mine_once ORDER BY id,weak,years,mine DESC NULLS LAST,my_id
 )
 SELECT jsonb_build_object('since',since,'shared',count(*) FILTER (WHERE NOT waiting),'rated',count(gap),
  'percent',CASE WHEN count(gap)>=3 THEN round(100-avg(gap)*100/9) END,
  'items',coalesce(jsonb_agg(jsonb_build_object('id',id::text,'mine',mine,'theirs',theirs,'my_status',my_status,'their_status',their_status,'waiting',waiting)
   ORDER BY waiting,gap IS NULL,mine+theirs DESC,gap,coalesce(mine,theirs) DESC NULLS LAST,id),'[]')) INTO result FROM shared;
 RETURN result;
END; $$;
