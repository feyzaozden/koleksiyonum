-- Yöneticinin kendi Claude hesabını siteye bağlaması. Yalnızca okuma: aşağıdaki işlevler içerik değiştirmez.
-- Kullanıcı adı, e-posta, not, yorum ve hesap kimliği hiçbir yanıtta yer almaz; kişiler "Kişi 1, Kişi 2" diye geçer.
-- Anahtarın kendisi saklanmaz, yalnızca özeti (sha256). Her yöneticinin tek anahtarı olur; yenisi eskisini geçersiz kılar.
CREATE TABLE collection.claude_connections (
 owner_id uuid PRIMARY KEY REFERENCES accounts.users(id) ON DELETE CASCADE,
 key_hash text NOT NULL UNIQUE CHECK(key_hash ~ '^[a-f0-9]{64}$'),
 created_at timestamptz NOT NULL DEFAULT now(),
 last_used_at timestamptz
);
-- Kişi numarası sabittir; hesap silinince numara yeniden kullanılmaz.
CREATE TABLE collection.claude_people (
 user_id uuid PRIMARY KEY REFERENCES accounts.users(id) ON DELETE CASCADE,
 number integer GENERATED ALWAYS AS IDENTITY UNIQUE
);
ALTER TABLE collection.claude_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE collection.claude_people ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON collection.claude_connections,collection.claude_people FROM PUBLIC,collection_app;

-- Yöneticinin tek tek görebildiği kişiler: kendisi, açık hesaplar ve arkadaşları (Ortak içerikler ile aynı kural).
CREATE FUNCTION collection.claude_visible(p_owner uuid) RETURNS TABLE(user_id uuid,username text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT p.id,p.username FROM collection.profiles p JOIN accounts.users u ON u.id=p.id
 WHERE u.disabled_at IS NULL AND u.email_verified_at IS NOT NULL AND (p.id=p_owner OR p.is_public
  OR EXISTS(SELECT 1 FROM collection.friendships f WHERE f.status='accepted'
   AND least(f.requester_id,f.recipient_id)=least(p_owner,p.id) AND greatest(f.requester_id,f.recipient_id)=greatest(p_owner,p.id)));
$$;
CREATE FUNCTION collection.claude_number_people(p_owner uuid) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$
 INSERT INTO collection.claude_people(user_id) SELECT v.user_id FROM collection.claude_visible(p_owner) v
 WHERE NOT EXISTS(SELECT 1 FROM collection.claude_people p WHERE p.user_id=v.user_id) ORDER BY random() ON CONFLICT DO NOTHING;
$$;

-- Site tarafı (oturumla): durum, anahtar oluşturma, iptal.
CREATE FUNCTION collection.manage_claude_connection(p_session text,p_action text,p_key_hash text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session); link collection.claude_connections; people jsonb:='[]';
BEGIN
 IF NOT EXISTS(SELECT 1 FROM collection.admins WHERE user_id=actor) THEN RAISE EXCEPTION USING ERRCODE='P0403',MESSAGE='Bu işlem için yetkin yok.'; END IF;
 IF p_action='create' THEN
  INSERT INTO collection.claude_connections(owner_id,key_hash) VALUES(actor,p_key_hash)
  ON CONFLICT(owner_id) DO UPDATE SET key_hash=excluded.key_hash,created_at=now(),last_used_at=NULL;
 ELSIF p_action='revoke' THEN DELETE FROM collection.claude_connections WHERE owner_id=actor;
 ELSIF p_action<>'status' THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz işlem.';
 END IF;
 SELECT * INTO link FROM collection.claude_connections WHERE owner_id=actor;
 IF link.owner_id IS NOT NULL THEN
  PERFORM collection.claude_number_people(actor);
  SELECT coalesce(jsonb_agg(jsonb_build_object('number',p.number,'username',v.username) ORDER BY p.number),'[]') INTO people
  FROM collection.claude_visible(actor) v JOIN collection.claude_people p ON p.user_id=v.user_id;
 END IF;
 RETURN jsonb_build_object('connected',link.owner_id IS NOT NULL,'created_at',link.created_at,'last_used_at',link.last_used_at,'people',people);
END; $$;

-- Claude tarafı (anahtarla): anahtarın sahibi hâlâ etkin bir yönetici mi?
CREATE FUNCTION collection.claude_owner(p_key_hash text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE owner uuid;
BEGIN
 SELECT c.owner_id INTO owner FROM collection.claude_connections c JOIN accounts.users u ON u.id=c.owner_id
 JOIN collection.admins a ON a.user_id=c.owner_id
 WHERE c.key_hash=p_key_hash AND u.disabled_at IS NULL AND u.email_verified_at IS NOT NULL;
 IF owner IS NULL THEN RAISE EXCEPTION USING ERRCODE='P0401',MESSAGE='Bağlantı anahtarı geçersiz.'; END IF;
 UPDATE collection.claude_connections SET last_used_at=now() WHERE owner_id=owner AND (last_used_at IS NULL OR last_used_at<now()-interval '1 minute');
 RETURN owner;
END; $$;

-- Tüm içerikler, ortak anahtarla (key) eşleştirilmiş. number yalnızca tek tek görülebilen kişilerde doludur.
CREATE FUNCTION collection.claude_items(p_owner uuid)
RETURNS TABLE(user_id uuid,number integer,category text,key text,title text,creator text,year text,status text,rating smallint,
 added_on date,started_on date,finished_on date)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 WITH base AS (
  SELECT i.*,CASE WHEN i.source='tmdb' THEN i.source_id END AS tmdb,
   collection.identity_part(i.title)||CASE WHEN i.category='muzik' THEN '|'||collection.identity_part(i.creator) ELSE '' END AS name
  FROM collection.items i JOIN accounts.users u ON u.id=i.user_id WHERE u.disabled_at IS NULL AND u.email_verified_at IS NOT NULL
 ), known AS (
  SELECT b.category,b.name,min(b.tmdb) AS tmdb FROM base b WHERE b.tmdb IS NOT NULL GROUP BY b.category,b.name HAVING count(DISTINCT b.tmdb)=1
 )
 SELECT b.user_id,p.number,b.category,coalesce('t'||coalesce(b.tmdb,k.tmdb),'n'||b.name),b.title,b.creator,b.year,b.status,b.rating,
  (b.added_at AT TIME ZONE 'Europe/Istanbul')::date,coalesce(b.start_date,(b.started_at AT TIME ZONE 'Europe/Istanbul')::date),
  (collection.item_finished_moment(b.status,b.finished_at,b.end_date,b.added_at) AT TIME ZONE 'Europe/Istanbul')::date
 FROM base b LEFT JOIN known k ON b.tmdb IS NULL AND k.category=b.category AND k.name=b.name
 LEFT JOIN collection.claude_visible(p_owner) v ON v.user_id=b.user_id
 LEFT JOIN collection.claude_people p ON p.user_id=v.user_id;
$$;

CREATE FUNCTION collection.claude_overview(p_key_hash text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE owner uuid:=collection.claude_owner(p_key_hash); result jsonb;
BEGIN
 PERFORM collection.claude_number_people(owner);
 WITH items AS MATERIALIZED (SELECT * FROM collection.claude_items(owner)), events AS (
  SELECT added_on AS day,category,'eklenen' AS kind FROM items
  UNION ALL SELECT started_on,category,'baslanan' FROM items WHERE started_on IS NOT NULL
  UNION ALL SELECT finished_on,category,'bitirilen' FROM items WHERE finished_on IS NOT NULL
 ), months AS (
  SELECT to_char(day,'YYYY-MM') AS month,category,count(*) FILTER(WHERE kind='eklenen') AS added,
   count(*) FILTER(WHERE kind='baslanan') AS started,count(*) FILTER(WHERE kind='bitirilen') AS finished
  FROM events WHERE day>=date_trunc('month',now() AT TIME ZONE 'Europe/Istanbul')-interval '23 months' GROUP BY 1,2
 )
 SELECT jsonb_build_object(
  'bugun',(now() AT TIME ZONE 'Europe/Istanbul')::date,
  'icerigi_olan_kisi',(SELECT count(DISTINCT user_id) FROM items),
  'turler',(SELECT coalesce(jsonb_agg(to_jsonb(q) ORDER BY q.tur),'[]') FROM (SELECT category AS tur,count(*) AS toplam,
    count(*) FILTER(WHERE status='bekliyor') AS bekleyen,count(*) FILTER(WHERE status='devam') AS devam_eden,
    count(*) FILTER(WHERE status='bitti') AS biten,count(rating) AS puanlanan,round(avg(rating),1) AS ortalama_puan FROM items GROUP BY category) q),
  'aylar',(SELECT coalesce(jsonb_agg(jsonb_build_object('ay',month,'tur',category,'eklenen',added,'baslanan',started,'bitirilen',finished) ORDER BY month DESC,category),'[]') FROM months)
 ) INTO result;
 RETURN result;
END; $$;

-- İçerik başına toplam. Yalnızca tek bir gizli hesapta bulunan içerik listelenmez.
CREATE FUNCTION collection.claude_works(p_key_hash text,p_category text,p_status text,p_search text,p_from date,p_to date,
 p_min_people integer,p_sort text,p_limit integer,p_offset integer) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE owner uuid:=collection.claude_owner(p_key_hash); result jsonb;
BEGIN
 PERFORM collection.claude_number_people(owner);
 WITH items AS MATERIALIZED (SELECT * FROM collection.claude_items(owner)), listed AS (
  SELECT category,key FROM items GROUP BY category,key HAVING count(number)>0 OR count(DISTINCT user_id)>1
 ), grouped AS (
  SELECT i.category,min(i.title) AS title,min(i.creator) AS creator,min(i.year) AS year,count(DISTINCT i.user_id) AS people,
   count(DISTINCT i.user_id) FILTER(WHERE i.status='bitti') AS finished,count(DISTINCT i.user_id) FILTER(WHERE i.status='devam') AS going,
   count(DISTINCT i.user_id) FILTER(WHERE i.status='bekliyor') AS waiting,count(i.rating) AS rated,round(avg(i.rating),1) AS average,
   min(i.rating) AS lowest,max(i.rating) AS highest,max(i.finished_on) AS last_finished
  FROM items i JOIN listed l ON l.category=i.category AND l.key=i.key
  WHERE (p_category IS NULL OR i.category=p_category) AND (p_status IS NULL OR i.status=p_status)
   AND (p_from IS NULL OR i.finished_on>=p_from) AND (p_to IS NULL OR i.finished_on<=p_to)
   AND (p_search IS NULL OR position(collection.search_fold(p_search) in collection.search_fold(i.title||' '||coalesce(i.creator,'')))>0)
  GROUP BY i.category,i.key HAVING count(DISTINCT i.user_id)>=p_min_people
 ), page AS (
  SELECT *,row_number() OVER (ORDER BY CASE p_sort WHEN 'puan' THEN average WHEN 'yeni' THEN last_finished-date '2000-01-01' ELSE people END DESC NULLS LAST,
   people DESC,rated DESC,title,category,creator,year) AS place FROM grouped
 )
 SELECT jsonb_build_object('toplam',(SELECT count(*) FROM grouped),'icerikler',coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
  'tur',category,'ad',title,'eser_sahibi',creator,'yil',year,'kisi',people,'bitiren',finished,'devam_eden',going,'bekleyen',waiting,
  'puanlayan',rated,'ortalama_puan',average,'en_dusuk',lowest,'en_yuksek',highest,'son_bitirilme',last_finished)) ORDER BY place),'[]')) INTO result
 FROM page WHERE place>p_offset AND place<=p_offset+p_limit;
 RETURN result;
END; $$;

CREATE FUNCTION collection.claude_people_list(p_key_hash text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE owner uuid:=collection.claude_owner(p_key_hash); result jsonb;
BEGIN
 PERFORM collection.claude_number_people(owner);
 WITH items AS MATERIALIZED (SELECT * FROM collection.claude_items(owner)), counts AS (
  SELECT user_id,number,category,count(*) AS total,count(*) FILTER(WHERE status='bitti') AS finished,round(avg(rating),1) AS average
  FROM items WHERE number IS NOT NULL GROUP BY 1,2,3
 ), people AS (
  SELECT number,jsonb_strip_nulls(jsonb_build_object('kisi','Kişi '||number,'numara',number,'baglanti_sahibi',CASE WHEN user_id=owner THEN true END,
   'turler',jsonb_agg(jsonb_build_object('tur',category,'toplam',total,'biten',finished,'ortalama_puan',average) ORDER BY category))) AS entry
  FROM counts GROUP BY user_id,number
 )
 SELECT jsonb_build_object('kisiler',(SELECT coalesce(jsonb_agg(entry ORDER BY number),'[]') FROM people),
  'gizli_hesap',(SELECT count(DISTINCT user_id) FROM items WHERE number IS NULL)) INTO result;
 RETURN result;
END; $$;

CREATE FUNCTION collection.claude_person(p_key_hash text,p_number integer,p_category text,p_status text,p_limit integer,p_offset integer) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE owner uuid:=collection.claude_owner(p_key_hash); result jsonb;
BEGIN
 PERFORM collection.claude_number_people(owner);
 IF NOT EXISTS(SELECT 1 FROM collection.claude_people p JOIN collection.claude_visible(owner) v ON v.user_id=p.user_id WHERE p.number=p_number) THEN
  RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='Bu numarada görülebilen bir kişi yok.';
 END IF;
 WITH mine AS MATERIALIZED (
  SELECT i.*,row_number() OVER (ORDER BY i.finished_on DESC NULLS LAST,i.added_on DESC,i.category,i.title,i.key) AS place
  FROM collection.claude_items(owner) i WHERE i.number=p_number AND (p_category IS NULL OR i.category=p_category) AND (p_status IS NULL OR i.status=p_status)
 )
 SELECT jsonb_build_object('kisi','Kişi '||p_number,'toplam',(SELECT count(*) FROM mine),'icerikler',coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
  'tur',category,'ad',title,'eser_sahibi',creator,'yil',year,'durum',status,'puan',rating,'eklenme',added_on,'baslama',started_on,'bitirme',finished_on)) ORDER BY place),'[]')) INTO result
 FROM mine WHERE place>p_offset AND place<=p_offset+p_limit;
 RETURN result;
END; $$;

-- İkili karşılaştırma: ortak bitirilenler ve ikisinin de puanladıklarında ortalama puan farkı.
CREATE FUNCTION collection.claude_taste(p_key_hash text,p_category text,p_min_shared integer) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE owner uuid:=collection.claude_owner(p_key_hash); result jsonb;
BEGIN
 PERFORM collection.claude_number_people(owner);
 WITH done AS MATERIALIZED (
  SELECT number,category,key,min(title) AS title,max(rating) AS rating FROM collection.claude_items(owner)
  WHERE number IS NOT NULL AND status='bitti' AND (p_category IS NULL OR category=p_category) GROUP BY number,category,key
 ), sizes AS (SELECT number,count(*) AS n FROM done GROUP BY number), pairs AS (
  SELECT a.number AS one,b.number AS two,count(*) AS shared,count(a.rating+b.rating) AS rated,round(avg(abs(a.rating-b.rating)),1) AS gap,
   (array_agg(jsonb_build_object('ad',a.title,'tur',a.category,'puanlar',jsonb_build_array(a.rating,b.rating))
    ORDER BY abs(a.rating-b.rating) NULLS LAST,a.rating+b.rating DESC NULLS LAST,a.title))[1:8] AS examples
  FROM done a JOIN done b ON b.category=a.category AND b.key=a.key AND b.number>a.number GROUP BY 1,2 HAVING count(*)>=p_min_shared
 ), scored AS (
  SELECT p.*,round(100.0*p.shared/(x.n+y.n-p.shared)) AS overlap FROM pairs p JOIN sizes x ON x.number=p.one JOIN sizes y ON y.number=p.two
  ORDER BY p.shared DESC,p.gap NULLS LAST,p.one,p.two LIMIT 60
 )
 SELECT jsonb_build_object('ikililer',coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('kisiler',jsonb_build_array('Kişi '||one,'Kişi '||two),
  'ortak_biten',shared,'ortusme_yuzdesi',overlap,'ikisinin_de_puanladigi',rated,'ortalama_puan_farki',gap,'ornekler',to_jsonb(examples)))
  ORDER BY shared DESC,gap NULLS LAST,one,two),'[]')) INTO result FROM scored;
 RETURN result;
END; $$;

REVOKE ALL ON FUNCTION collection.claude_visible(uuid),collection.claude_number_people(uuid),collection.claude_items(uuid),
 collection.manage_claude_connection(text,text,text),collection.claude_owner(text),collection.claude_overview(text),
 collection.claude_works(text,text,text,text,date,date,integer,text,integer,integer),collection.claude_people_list(text),
 collection.claude_person(text,integer,text,text,integer,integer),collection.claude_taste(text,text,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION collection.manage_claude_connection(text,text,text),collection.claude_owner(text),collection.claude_overview(text),
 collection.claude_works(text,text,text,text,date,date,integer,text,integer,integer),collection.claude_people_list(text),
 collection.claude_person(text,integer,text,text,integer,integer),collection.claude_taste(text,text,integer) TO collection_app;
