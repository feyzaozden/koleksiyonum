-- Yılın özeti: 1 Ocak 00:00'da (İstanbul) geçen yılın özeti herkes için bir kez hesaplanır ve saklanır.
-- Zile bildirim düşer, kısa bir e-posta gider (aylık mektup e-postası açık olanlara). Hiç içeriği olmayan da özeti açabilir:
-- zamanından sonra açan ama listede olmayan kişinin özeti ilk açılışta hazırlanır.
-- Yıl penceresi: yılın 1 Ocak 00:00'ı ile ertesi yılın 1 Ocak 00:00'ı arası, İstanbul saati.
-- Müziğin durumu yoktur: müzik için o yıl eklenen şarkılar sayılır; film, dizi ve kitap için o yıl bitirilenler.

CREATE FUNCTION collection.year_start(p_year integer) RETURNS timestamptz
LANGUAGE sql IMMUTABLE SET search_path='' AS $$ SELECT make_timestamptz(p_year,1,1,0,0,0,'Europe/Istanbul'); $$;

CREATE TABLE collection.year_summaries (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 user_id uuid NOT NULL REFERENCES accounts.users(id) ON DELETE CASCADE,
 year integer NOT NULL CHECK(year BETWEEN 2026 AND 2100),
 data jsonb NOT NULL CHECK(jsonb_typeof(data)='object'),
 created_at timestamptz NOT NULL DEFAULT now(),
 opened_at timestamptz,
 intro_seen_at timestamptz,
 emailed_at timestamptz,
 email_attempts integer NOT NULL DEFAULT 0,
 UNIQUE(user_id,year)
);
ALTER TABLE collection.year_summaries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON collection.year_summaries FROM PUBLIC,collection_app;
REVOKE ALL ON SEQUENCE collection.year_summaries_id_seq FROM PUBLIC,collection_app;

ALTER TABLE collection.notifications ADD COLUMN year_summary_id bigint REFERENCES collection.year_summaries(id) ON DELETE CASCADE;
ALTER TABLE collection.notifications DROP CONSTRAINT notifications_kind_check;
ALTER TABLE collection.notifications ADD CONSTRAINT notifications_kind_check
 CHECK(kind IN ('reaction','comment','reply','comment_reaction','friend_request','friend','letter','year_summary'));

-- Bir kişinin yılı: ajandanın 14 sayfasında görünen her şey.
CREATE FUNCTION collection.year_summary_data(p_user uuid,p_year integer,p_until timestamptz DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE
 w_start timestamptz:=collection.year_start(p_year);
 w_end timestamptz:=least(collection.year_start(p_year+1),coalesce(p_until,'infinity'::timestamptz));
 result jsonb;
BEGIN
 WITH mine AS (
   SELECT i.*,collection.item_finished_moment(i.status,i.finished_at,i.end_date,i.added_at) AS fin
   FROM collection.items i WHERE i.user_id=p_user
 ), done AS (
   SELECT *,(fin AT TIME ZONE 'Europe/Istanbul')::date AS fin_day FROM mine
   WHERE category<>'muzik' AND fin>=w_start AND fin<w_end
 ), songs AS (SELECT * FROM mine WHERE category='muzik' AND added_at>=w_start AND added_at<w_end),
 days AS (SELECT DISTINCT fin_day AS d FROM done),
 runs AS (SELECT count(*) AS n FROM (SELECT d,d-(row_number() OVER (ORDER BY d))::integer AS grp FROM days) x GROUP BY grp),
 people AS (
   SELECT p_user AS id,true AS me
   UNION
   SELECT CASE WHEN fr.requester_id=p_user THEN fr.recipient_id ELSE fr.requester_id END,false
   FROM collection.friendships fr WHERE fr.status='accepted' AND p_user IN (fr.requester_id,fr.recipient_id)
 ), league AS (
   SELECT pe.me,pr.display_name AS name,pr.username,
     count(*) FILTER(WHERE i.category<>'muzik' AND collection.item_finished_moment(i.status,i.finished_at,i.end_date,i.added_at)>=w_start
       AND collection.item_finished_moment(i.status,i.finished_at,i.end_date,i.added_at)<w_end) AS finished,
     count(*) FILTER(WHERE i.category='film' AND collection.item_finished_moment(i.status,i.finished_at,i.end_date,i.added_at)>=w_start
       AND collection.item_finished_moment(i.status,i.finished_at,i.end_date,i.added_at)<w_end) AS films,
     count(*) FILTER(WHERE i.category='kitap' AND collection.item_finished_moment(i.status,i.finished_at,i.end_date,i.added_at)>=w_start
       AND collection.item_finished_moment(i.status,i.finished_at,i.end_date,i.added_at)<w_end) AS books,
     count(*) FILTER(WHERE i.category='muzik' AND i.added_at>=w_start AND i.added_at<w_end) AS songs
   FROM people pe JOIN collection.profiles pr ON pr.id=pe.id JOIN accounts.users u ON u.id=pe.id AND u.disabled_at IS NULL
   LEFT JOIN collection.items i ON i.user_id=pe.id
   GROUP BY pe.me,pr.display_name,pr.username
 ), ranked AS (
   SELECT *,finished+songs AS total,row_number() OVER (ORDER BY finished+songs DESC,me DESC,username) AS place FROM league
 ),
 pick AS (
   SELECT id,title,creator,category,rating,poster_path,music_release_id,youtube_id,fin,added_at,featured_at FROM done
   UNION ALL
   SELECT id,title,creator,category,rating,poster_path,music_release_id,youtube_id,NULL,added_at,featured_at FROM songs
 )
 SELECT jsonb_build_object(
  'year',p_year,
  'name',(SELECT display_name FROM collection.profiles WHERE id=p_user),
  'counts',jsonb_build_object('film',(SELECT count(*) FROM done WHERE category='film'),'dizi',(SELECT count(*) FROM done WHERE category='dizi'),
     'kitap',(SELECT count(*) FROM done WHERE category='kitap'),'muzik',(SELECT count(*) FROM songs)),
  'total',(SELECT count(*) FROM done)+(SELECT count(*) FROM songs),
  'added',(SELECT count(*) FROM mine WHERE added_at>=w_start AND added_at<w_end),
  'busiest',(SELECT jsonb_build_object('month',m,'count',n) FROM (
     SELECT extract(month FROM fin_day)::integer AS m,count(*) AS n FROM done GROUP BY 1 ORDER BY 2 DESC,1 LIMIT 1) b),
  'avg_rating',(SELECT round(avg(rating))::integer FROM done WHERE rating IS NOT NULL),
  'tens_total',(SELECT count(*) FROM pick WHERE rating=10),
  'tens',(SELECT coalesce(jsonb_agg(jsonb_build_object('title',title,'category',category,'poster_path',poster_path,
     'music_release_id',music_release_id,'youtube_id',youtube_id) ORDER BY coalesce(fin,added_at) DESC,id DESC),'[]'::jsonb)
     FROM (SELECT * FROM pick WHERE rating=10 ORDER BY coalesce(fin,added_at) DESC,id DESC LIMIT 5) t),
  'first',(SELECT jsonb_build_object('title',title,'category',category,'date',fin_day) FROM done ORDER BY fin,id LIMIT 1),
  'last',(SELECT jsonb_build_object('title',title,'category',category,'date',fin_day) FROM done ORDER BY fin DESC,id DESC LIMIT 1),
  'months',(SELECT jsonb_agg(coalesce((SELECT jsonb_agg(jsonb_build_object('title',title,'category',category) ORDER BY fin,id)
     FROM (SELECT * FROM done WHERE extract(month FROM fin_day)=m ORDER BY fin,id LIMIT 60) x),'[]'::jsonb) ORDER BY m)
     FROM generate_series(1,12) m),
  'awards',jsonb_build_object(
     'film',(SELECT jsonb_build_object('title',title,'rating',rating) FROM done WHERE category='film' ORDER BY rating DESC NULLS LAST,fin DESC,id DESC LIMIT 1),
     'dizi',(SELECT jsonb_build_object('title',title,'rating',rating) FROM done WHERE category='dizi' ORDER BY rating DESC NULLS LAST,fin DESC,id DESC LIMIT 1),
     'kitap',(SELECT jsonb_build_object('title',title,'rating',rating) FROM done WHERE category='kitap' ORDER BY rating DESC NULLS LAST,fin DESC,id DESC LIMIT 1),
     'muzik',(SELECT jsonb_build_object('title',title,'rating',rating) FROM songs ORDER BY rating DESC NULLS LAST,featured_at DESC NULLS LAST,added_at DESC,id DESC LIMIT 1)),
  'records',jsonb_build_object(
     'fastest_book',(SELECT jsonb_build_object('title',title,'days',fin_day-start_date+1) FROM done
        WHERE category='kitap' AND start_date IS NOT NULL AND start_date<=fin_day ORDER BY fin_day-start_date,fin,id LIMIT 1),
     'streak',coalesce((SELECT max(n) FROM runs),0),
     'best_day',(SELECT jsonb_build_object('date',fin_day,'count',count(*)) FROM done GROUP BY fin_day ORDER BY count(*) DESC,fin_day LIMIT 1)),
  'league',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',name,'username',username,'me',me,'total',total,'place',place) ORDER BY place),'[]'::jsonb)
     FROM (SELECT * FROM ranked ORDER BY place LIMIT 20) r),
  'league_place',(SELECT place FROM ranked WHERE me),
  'league_size',(SELECT count(*) FROM ranked),
  'film_champ',(SELECT jsonb_build_object('name',CASE WHEN me THEN NULL ELSE name END,'me',me,'count',films) FROM ranked WHERE films>0 ORDER BY films DESC,me DESC,username LIMIT 1),
  'book_champ',(SELECT jsonb_build_object('name',CASE WHEN me THEN NULL ELSE name END,'me',me,'count',books) FROM ranked WHERE books>0 ORDER BY books DESC,me DESC,username LIMIT 1),
  'carry_total',(SELECT count(*) FROM mine WHERE category<>'muzik' AND status='devam'),
  'carry',(SELECT coalesce(jsonb_agg(jsonb_build_object('title',title,'category',category) ORDER BY s DESC NULLS LAST,id DESC),'[]'::jsonb)
     FROM (SELECT id,title,category,coalesce(started_at,start_date::timestamptz,added_at) AS s FROM mine
       WHERE category<>'muzik' AND status='devam' ORDER BY 4 DESC NULLS LAST,id DESC LIMIT 4) c)
 ) INTO result;
 RETURN result;
END; $$;

-- Özetin açıldığı an: yılın bitişi.
CREATE FUNCTION collection.year_summary_due(p_year integer) RETURNS timestamptz
LANGUAGE sql IMMUTABLE SET search_path='' AS $$ SELECT collection.year_start(p_year+1); $$;

-- Zamanı gelen özetleri hazırlar ve zile bildirim bırakır. Her çağrı en fazla 300 kişilik; kalanlar bir sonraki dakikada.
-- Sunucu o an kapalıysa 3 gün içinde yine hazırlanır; daha sonra açan kişinin özeti ilk açılışta hazırlanır.
CREATE FUNCTION collection.deliver_year_summaries_at(p_now timestamptz) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE v_year integer:=extract(year FROM p_now AT TIME ZONE 'Europe/Istanbul')::integer-1; n integer;
BEGIN
 IF v_year<2026 OR p_now<collection.year_summary_due(v_year) OR p_now>=collection.year_summary_due(v_year)+interval '3 days' THEN RETURN 0; END IF;
 PERFORM pg_advisory_xact_lock(761118);
 WITH made_rows AS (
  INSERT INTO collection.year_summaries(user_id,year,data)
  SELECT u.id,v_year,collection.year_summary_data(u.id,v_year)
  FROM accounts.users u JOIN collection.profiles p ON p.id=u.id
  WHERE u.disabled_at IS NULL AND u.email_verified_at IS NOT NULL
    AND NOT EXISTS(SELECT 1 FROM collection.year_summaries y WHERE y.user_id=u.id AND y.year=v_year)
  ORDER BY u.created_at,u.id LIMIT 300
  ON CONFLICT DO NOTHING RETURNING id,user_id,created_at
 )
 INSERT INTO collection.notifications(owner_id,actor_id,kind,year_summary_id,event_key,created_at)
 SELECT user_id,user_id,'year_summary',id,'year_summary:'||v_year,created_at FROM made_rows
 ON CONFLICT DO NOTHING;
 GET DIAGNOSTICS n=ROW_COUNT;
 RETURN n;
END; $$;
CREATE FUNCTION collection.deliver_due_year_summaries() RETURNS integer
LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$ SELECT collection.deliver_year_summaries_at(now()); $$;

-- Kişinin özetini getirir; yoksa ve zamanı geldiyse hazırlar (bildirimiyle birlikte).
CREATE FUNCTION collection.ensure_year_summary(p_user uuid,p_year integer,p_now timestamptz DEFAULT now()) RETURNS collection.year_summaries
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE y collection.year_summaries;
BEGIN
 SELECT * INTO y FROM collection.year_summaries WHERE user_id=p_user AND year=p_year;
 IF FOUND OR p_now<collection.year_summary_due(p_year) THEN RETURN y; END IF;
 INSERT INTO collection.year_summaries(user_id,year,data) VALUES(p_user,p_year,collection.year_summary_data(p_user,p_year))
 ON CONFLICT DO NOTHING RETURNING * INTO y;
 IF y.id IS NULL THEN SELECT * INTO y FROM collection.year_summaries WHERE user_id=p_user AND year=p_year;
 ELSE
   INSERT INTO collection.notifications(owner_id,actor_id,kind,year_summary_id,event_key,created_at)
   VALUES(p_user,p_user,'year_summary',y.id,'year_summary:'||p_year,y.created_at) ON CONFLICT DO NOTHING;
 END IF;
 RETURN y;
END; $$;

-- status: özet açık mı, açılış bileti görüldü mü, kişi yönetici mi (önizleme için)
-- get / open / intro-seen: kendi özeti; preview: yönetici, yılın şu ana kadarki hâlini görür, hiçbir şey kaydedilmez.
CREATE FUNCTION collection.year_summary(p_session text,p_operation text,p_data jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session); y collection.year_summaries;
 v_year integer:=2026; admin boolean;
 cur integer:=extract(year FROM now() AT TIME ZONE 'Europe/Istanbul')::integer;
BEGIN
 -- En son biten yıl (2026'dan önce özet yok).
 IF cur-1>=2026 THEN v_year:=cur-1; END IF;
 admin:=EXISTS(SELECT 1 FROM collection.admins WHERE user_id=actor);
 IF p_operation='status' THEN
   IF now()<collection.year_summary_due(v_year) THEN RETURN jsonb_build_object('year',v_year,'available',false,'admin',admin); END IF;
   SELECT * INTO y FROM collection.year_summaries WHERE user_id=actor AND year=v_year;
   RETURN jsonb_build_object('year',v_year,'available',true,'admin',admin,'opened',y.opened_at IS NOT NULL,'intro_seen',y.intro_seen_at IS NOT NULL);
 ELSIF p_operation='preview' THEN
   IF NOT admin THEN RAISE EXCEPTION USING ERRCODE='P0403',MESSAGE='Bu işlem için yetkin yok.'; END IF;
   RETURN jsonb_build_object('summary',jsonb_build_object('year',v_year,'preview',true,'data',collection.year_summary_data(actor,v_year,now())));
 ELSIF p_operation IN ('get','open','intro-seen') THEN
   IF now()<collection.year_summary_due(v_year) THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='Yılın özeti henüz hazır değil.'; END IF;
   y:=collection.ensure_year_summary(actor,v_year);
   IF p_operation='open' THEN
     UPDATE collection.year_summaries SET opened_at=coalesce(opened_at,now()) WHERE id=y.id RETURNING * INTO y;
     UPDATE collection.notifications SET read_at=coalesce(read_at,now()) WHERE year_summary_id=y.id AND owner_id=actor;
   ELSIF p_operation='intro-seen' THEN
     UPDATE collection.year_summaries SET intro_seen_at=coalesce(intro_seen_at,now()) WHERE id=y.id RETURNING * INTO y;
   END IF;
   RETURN jsonb_build_object('summary',jsonb_build_object('year',y.year,'preview',false,'data',y.data,'created_at',y.created_at,
     'opened',y.opened_at IS NOT NULL,'intro_seen',y.intro_seen_at IS NOT NULL));
 END IF;
 RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz işlem.';
END; $$;

-- "Özetin hazır" e-postası: aylık mektup e-postası açık olanlara, özet hazırlandıktan sonraki 3 gün içinde, en fazla 3 deneme.
CREATE FUNCTION collection.claim_year_summary_emails() RETURNS TABLE(summary_id text,user_id uuid,email text,name text,lang text,year integer)
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 RETURN QUERY
 WITH picked AS (
   SELECT s.id FROM collection.year_summaries s JOIN accounts.users u ON u.id=s.user_id JOIN collection.profiles p ON p.id=s.user_id
   WHERE s.emailed_at IS NULL AND s.email_attempts<3 AND s.created_at>now()-interval '3 days'
     AND s.created_at<collection.year_summary_due(s.year)+interval '3 days'
     AND p.letter_mode='both' AND u.disabled_at IS NULL AND u.email_verified_at IS NOT NULL
   ORDER BY s.id LIMIT 20 FOR UPDATE OF s SKIP LOCKED
 ), claimed AS (
   UPDATE collection.year_summaries s SET email_attempts=s.email_attempts+1 FROM picked WHERE s.id=picked.id RETURNING s.*
 )
 SELECT c.id::text,c.user_id,u.email,p.display_name,p.lang,c.year
 FROM claimed c JOIN accounts.users u ON u.id=c.user_id JOIN collection.profiles p ON p.id=c.user_id ORDER BY c.id;
END; $$;
CREATE FUNCTION collection.mark_year_summary_emailed(p_summary bigint) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$
 UPDATE collection.year_summaries SET emailed_at=coalesce(emailed_at,now()) WHERE id=p_summary;
$$;

-- Bildirim görünürlüğü: özet bildirimi de her zaman sahibine görünür.
CREATE OR REPLACE FUNCTION collection.notification_visible(p_actor uuid,p_item bigint,p_friendship uuid,p_kind text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT CASE WHEN p_kind IN ('letter','year_summary') THEN true WHEN p_friendship IS NOT NULL THEN EXISTS(
   SELECT 1 FROM collection.friendships f JOIN accounts.users a ON a.id=f.requester_id JOIN accounts.users b ON b.id=f.recipient_id
   WHERE f.id=p_friendship AND p_actor IN (f.requester_id,f.recipient_id) AND a.disabled_at IS NULL AND b.disabled_at IS NULL)
 ELSE EXISTS(SELECT 1 FROM collection.items i JOIN accounts.users u ON u.id=i.user_id JOIN collection.profiles p ON p.id=i.user_id
   WHERE i.id=p_item AND u.disabled_at IS NULL AND u.email_verified_at IS NOT NULL AND
   (i.user_id=p_actor OR (p_kind='reaction' AND p.is_public) OR EXISTS(SELECT 1 FROM collection.friendships f WHERE f.status='accepted' AND
     least(f.requester_id,f.recipient_id)=least(p_actor,i.user_id) AND greatest(f.requester_id,f.recipient_id)=greatest(p_actor,i.user_id)))) END;
$$;

-- Bildirim listesi: özet bildirimleri yılını ('year') taşır; hedefi özetin kendisidir.
CREATE OR REPLACE FUNCTION collection.notifications(p_session text,p_operation text,p_data jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session); n collection.notifications; result jsonb; unread bigint;
 before_id bigint:=coalesce((p_data->>'before_id')::bigint,0); item jsonb; c collection.comments;
BEGIN
 IF p_operation='read' THEN
   UPDATE collection.notifications SET read_at=coalesce(read_at,now()) WHERE id=(p_data->>'id')::bigint AND owner_id=actor;
   IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='Bildirim bulunamadı.'; END IF;
   RETURN jsonb_build_object('ok',true);
 ELSIF p_operation='target' THEN
   SELECT * INTO n FROM collection.notifications WHERE id=(p_data->>'id')::bigint AND owner_id=actor;
   IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='Bildirim bulunamadı.'; END IF;
   IF n.kind='letter' THEN RETURN jsonb_build_object('kind','letter','letter_id',n.letter_id::text); END IF;
   IF n.kind='year_summary' THEN RETURN jsonb_build_object('kind','year_summary','year',(SELECT year FROM collection.year_summaries WHERE id=n.year_summary_id)); END IF;
   IF NOT collection.notification_visible(actor,n.item_id,n.friendship_id,n.kind) THEN
     RAISE EXCEPTION USING ERRCODE='P0403',MESSAGE='Bu içeriğe artık erişilemiyor.';
   END IF;
   IF n.friendship_id IS NOT NULL THEN RETURN jsonb_build_object('kind',n.kind,'profile_id',n.actor_id); END IF;
   PERFORM collection.discussion_access(actor,n.item_id,n.kind<>'reaction');
   SELECT jsonb_build_object('id',id::text,'title',title,'creator',creator,'year',year,'category',category,'note',note,'rating',rating,'poster_path',poster_path) INTO item FROM collection.items WHERE id=n.item_id;
   IF n.comment_id IS NOT NULL THEN
     SELECT * INTO c FROM collection.comments WHERE id=n.comment_id AND deleted_at IS NULL AND author_id IS NOT NULL;
     IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='Yorum artık mevcut değil.'; END IF;
   END IF;
   RETURN jsonb_build_object('kind',n.kind,'item',item,'comment_id',c.id::text,
     'cursor',CASE WHEN c.id IS NOT NULL THEN jsonb_build_object('after_thread',coalesce(c.parent_id,c.id)::text,'after_id',(c.id-1)::text) END,
     'root',CASE WHEN c.parent_id IS NOT NULL THEN collection.comment_view(actor,(SELECT user_id FROM collection.items WHERE id=n.item_id),c.parent_id) END);
 ELSIF p_operation NOT IN ('list','count') THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz işlem.'; END IF;
 SELECT count(*) INTO unread FROM collection.notifications r WHERE r.owner_id=actor AND r.read_at IS NULL AND collection.notification_visible(actor,r.item_id,r.friendship_id,r.kind);
 IF p_operation='count' THEN RETURN jsonb_build_object('unread',unread); END IF;
 SELECT coalesce(jsonb_agg(to_jsonb(q)-'sort_id' ORDER BY q.sort_id DESC),'[]'::jsonb) INTO result FROM (
   SELECT r.id::text,r.id AS sort_id,r.kind,r.item_id::text,r.comment_id::text,r.reaction,r.created_at,r.read_at,i.title,i.category,
     CASE WHEN r.kind IN ('friend','friend_request') OR (r.kind IN ('comment','reply') AND NOT cm.anonymous) THEN p.username END AS username,
     CASE WHEN r.kind IN ('friend','friend_request') OR (r.kind IN ('comment','reply') AND NOT cm.anonymous) THEN p.id END AS profile_id,
     r.letter_id::text AS letter_id,to_char(l.period,'YYYY-MM') AS period,ys.year AS summary_year
   FROM collection.notifications r LEFT JOIN collection.items i ON i.id=r.item_id LEFT JOIN collection.comments cm ON cm.id=r.comment_id
   LEFT JOIN collection.profiles p ON p.id=r.actor_id LEFT JOIN collection.letters l ON l.id=r.letter_id
   LEFT JOIN collection.year_summaries ys ON ys.id=r.year_summary_id
   WHERE r.owner_id=actor AND (before_id=0 OR r.id<before_id) AND collection.notification_visible(actor,r.item_id,r.friendship_id,r.kind)
   ORDER BY r.id DESC LIMIT 30
 ) q;
 RETURN jsonb_build_object('unread',unread,'entries',result);
END; $$;

REVOKE ALL ON FUNCTION collection.year_start(integer),collection.year_summary_data(uuid,integer,timestamptz),collection.year_summary_due(integer),
 collection.deliver_year_summaries_at(timestamptz),collection.deliver_due_year_summaries(),collection.ensure_year_summary(uuid,integer,timestamptz),
 collection.year_summary(text,text,jsonb),collection.claim_year_summary_emails(),collection.mark_year_summary_emailed(bigint) FROM PUBLIC,collection_app;
GRANT EXECUTE ON FUNCTION collection.year_summary(text,text,jsonb),collection.deliver_due_year_summaries(),
 collection.claim_year_summary_emails(),collection.mark_year_summary_emailed(bigint) TO collection_app;
