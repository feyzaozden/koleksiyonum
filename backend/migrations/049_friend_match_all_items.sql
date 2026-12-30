-- "Ortak içerikler" listesi artık bütün ortak içerikleri verir (önce yalnızca çok sevilen ve farklı puanlananlar vardı).
-- Sıra: ikisinin de puanladıkları (toplam puana göre), sonra puanı eksik olanlar. Yüzde kuralı aynıdır (en az 5 ortak puan).
CREATE OR REPLACE FUNCTION collection.friend_match(p_session text,p_user uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session); since timestamptz; result jsonb;
BEGIN
 SELECT f.accepted_at INTO since FROM collection.friendships f JOIN accounts.users u ON u.id=p_user
  WHERE f.status='accepted' AND p_user<>actor AND u.disabled_at IS NULL AND u.email_verified_at IS NOT NULL
   AND least(f.requester_id,f.recipient_id)=least(actor,p_user) AND greatest(f.requester_id,f.recipient_id)=greatest(actor,p_user);
 IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0403',MESSAGE='Bu bilgi yalnızca arkadaşlara açık.'; END IF;
 WITH base AS (
  SELECT i.id,i.user_id,i.category,i.rating,CASE WHEN i.source='tmdb' THEN i.source_id END AS tmdb,
   collection.identity_part(i.title)||CASE WHEN i.category='muzik' THEN '|'||collection.identity_part(i.creator) ELSE '' END AS name
  FROM collection.items i WHERE i.user_id IN (actor,p_user)
 ), known AS (
  SELECT b.category,b.name,min(b.tmdb) AS tmdb FROM base b WHERE b.tmdb IS NOT NULL GROUP BY b.category,b.name HAVING count(DISTINCT b.tmdb)=1
 ), keyed AS (
  SELECT DISTINCT ON (q.user_id,q.category,q.key) q.* FROM (
   SELECT b.id,b.user_id,b.category,b.rating,coalesce('t'||coalesce(b.tmdb,k.tmdb),'n'||b.name) AS key
   FROM base b LEFT JOIN known k ON b.tmdb IS NULL AND k.category=b.category AND k.name=b.name
  ) q ORDER BY q.user_id,q.category,q.key,q.rating DESC NULLS LAST,q.id
 ), shared AS (
  SELECT y.id,m.rating AS mine,y.rating AS theirs,abs(m.rating-y.rating) AS gap
  FROM keyed m JOIN keyed y ON y.category=m.category AND y.key=m.key WHERE m.user_id=actor AND y.user_id=p_user
 )
 SELECT jsonb_build_object('since',since,'shared',count(*),'rated',count(gap),
  'percent',CASE WHEN count(gap)>=5 THEN round(100-avg(gap)*100/9) END,
  'items',coalesce(jsonb_agg(jsonb_build_object('id',id::text,'mine',mine,'theirs',theirs)
   ORDER BY gap IS NULL,mine+theirs DESC,gap,coalesce(mine,theirs) DESC NULLS LAST,id),'[]')) INTO result FROM shared;
 RETURN result;
END; $$;
