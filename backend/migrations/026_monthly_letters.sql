-- Aylık mektup: her ayın son günü 12:00'de (İstanbul) o ayın özeti hazırlanır.
-- Bir mektubun dönemi, önceki ayın son günü 12:00 ile bu ayın son günü 12:00 arasıdır;
-- 12:00'den sonra bitirilenler bir sonraki ayın mektubunda görünür.

-- Bir içeriğin "bitti" yapıldığı an. Eskiden saklanmadığı için eski kayıtlarda boş kalır.
ALTER TABLE collection.items ADD COLUMN finished_at timestamptz;
CREATE FUNCTION collection.track_finished() RETURNS trigger
LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NEW.status='bitti' THEN
   IF TG_OP='INSERT' OR OLD.status IS DISTINCT FROM 'bitti' THEN NEW.finished_at:=now(); END IF;
 ELSE NEW.finished_at:=NULL; END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER items_track_finished BEFORE INSERT OR UPDATE OF status ON collection.items
 FOR EACH ROW EXECUTE FUNCTION collection.track_finished();

-- Bitirme anı: bitiş tarihi bitirme anıyla aynı günse kesin an; elle başka bir bitiş tarihi
-- girildiyse o günün başı; ikisi de yoksa (eski kayıt) eklenme anı.
CREATE FUNCTION collection.item_finished_moment(p_status text,p_finished timestamptz,p_end date,p_added timestamptz) RETURNS timestamptz
LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT CASE WHEN p_status<>'bitti' THEN NULL
  WHEN p_finished IS NOT NULL AND (p_end IS NULL OR p_end=(p_finished AT TIME ZONE 'Europe/Istanbul')::date) THEN p_finished
  WHEN p_end IS NOT NULL THEN p_end::timestamp AT TIME ZONE 'Europe/Istanbul'
  ELSE p_added END;
$$;

-- Bir ayın mektup anı: o ayın son günü 12:00, İstanbul saati.
CREATE FUNCTION collection.letter_cutoff(p_month date) RETURNS timestamptz
LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT ((date_trunc('month',p_month)+interval '1 month'-interval '1 day')::date+time '12:00') AT TIME ZONE 'Europe/Istanbul';
$$;

ALTER TABLE collection.profiles ADD COLUMN letter_mode text NOT NULL DEFAULT 'both' CHECK(letter_mode IN ('both','site','off'));

CREATE TABLE collection.letters (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 user_id uuid NOT NULL REFERENCES accounts.users(id) ON DELETE CASCADE,
 period date NOT NULL CHECK(period=date_trunc('month',period)::date),
 data jsonb NOT NULL CHECK(jsonb_typeof(data)='object'),
 created_at timestamptz NOT NULL DEFAULT now(),
 opened_at timestamptz,
 emailed_at timestamptz,
 UNIQUE(user_id,period)
);
CREATE INDEX letters_owner_recent ON collection.letters(user_id,period DESC);
ALTER TABLE collection.letters ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON collection.letters FROM PUBLIC,collection_app;
REVOKE ALL ON SEQUENCE collection.letters_id_seq FROM PUBLIC,collection_app;

-- Zildeki bildirim: kişinin kendisi "gönderen" sayılır, çünkü mektubu site gönderir.
ALTER TABLE collection.notifications ADD COLUMN letter_id bigint REFERENCES collection.letters(id) ON DELETE CASCADE;
ALTER TABLE collection.notifications DROP CONSTRAINT notifications_kind_check;
ALTER TABLE collection.notifications ADD CONSTRAINT notifications_kind_check
 CHECK(kind IN ('reaction','comment','reply','comment_reaction','friend_request','friend','letter'));

-- Mektubun içeriği, mektup anında bir kez hesaplanır ve saklanır.
-- Şarkıların durumu yoktur (hepsi 'bekliyor' saklanır): bitirilen ve bekleyen sayılmaz, eklenenler ayrıca sayılır.
CREATE FUNCTION collection.letter_data(p_user uuid,p_period date) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE
 w_start timestamptz:=collection.letter_cutoff((p_period-interval '1 month')::date);
 w_end timestamptz:=collection.letter_cutoff(p_period);
 prev_start timestamptz:=collection.letter_cutoff((p_period-interval '2 months')::date);
 ly_start timestamptz:=collection.letter_cutoff((p_period-interval '13 months')::date);
 ly_end timestamptz:=collection.letter_cutoff((p_period-interval '12 months')::date);
 result jsonb;
BEGIN
 WITH mine AS (
   SELECT i.*,collection.item_finished_moment(i.status,i.finished_at,i.end_date,i.added_at) AS fin
   FROM collection.items i WHERE i.user_id=p_user
 ), done AS (SELECT * FROM mine WHERE category<>'muzik' AND fin>=w_start AND fin<w_end),
 friend_adds AS (
   SELECT lower(btrim(f.title)) AS key,f.category,min(f.title) AS title,count(DISTINCT f.user_id) AS people
   FROM collection.items f
   JOIN collection.friendships fr ON fr.status='accepted' AND
     ((fr.requester_id=p_user AND fr.recipient_id=f.user_id) OR (fr.recipient_id=p_user AND fr.requester_id=f.user_id))
   JOIN accounts.users u ON u.id=f.user_id AND u.disabled_at IS NULL
   WHERE f.added_at>=w_start AND f.added_at<w_end AND f.category<>'muzik'
   GROUP BY lower(btrim(f.title)),f.category HAVING count(DISTINCT f.user_id)>=2
 )
 SELECT jsonb_build_object(
  'period',to_char(p_period,'YYYY-MM'),
  'finished',(SELECT jsonb_build_object('total',count(*),'film',count(*) FILTER(WHERE category='film'),
     'dizi',count(*) FILTER(WHERE category='dizi'),'kitap',count(*) FILTER(WHERE category='kitap')) FROM done),
  'previous_total',(SELECT count(*) FROM mine WHERE category<>'muzik' AND fin>=prev_start AND fin<w_start),
  'added',(SELECT count(*) FROM mine WHERE category<>'muzik' AND added_at>=w_start AND added_at<w_end),
  'songs',(SELECT count(*) FROM mine WHERE category='muzik' AND added_at>=w_start AND added_at<w_end),
  'top',(SELECT jsonb_build_object('id',id::text,'title',title,'creator',creator,'category',category,'rating',rating,
     'poster_path',poster_path,'music_release_id',music_release_id,'youtube_id',youtube_id)
     FROM done WHERE rating IS NOT NULL ORDER BY rating DESC,fin DESC,id DESC LIMIT 1),
  'longest',(SELECT jsonb_build_object('id',id::text,'title',title,'category',category,
     'days',(fin AT TIME ZONE 'Europe/Istanbul')::date-start_date+1)
     FROM done WHERE category='kitap' AND start_date IS NOT NULL AND start_date<=(fin AT TIME ZONE 'Europe/Istanbul')::date
     ORDER BY (fin AT TIME ZONE 'Europe/Istanbul')::date-start_date DESC,id DESC LIMIT 1),
  'friends_top',(SELECT jsonb_build_object('title',a.title,'category',a.category,'people',a.people,
     'own_status',(SELECT m.status FROM mine m WHERE lower(btrim(m.title))=a.key AND m.category=a.category ORDER BY m.id LIMIT 1))
     FROM friend_adds a ORDER BY a.people DESC,a.title LIMIT 1),
  'waiting_total',(SELECT count(*) FROM mine WHERE category<>'muzik' AND status='bekliyor'),
  'waiting',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',w.id::text,'title',w.title,'creator',w.creator,'category',w.category,
     'status',w.status,'poster_path',w.poster_path,'music_release_id',w.music_release_id,'youtube_id',w.youtube_id) ORDER BY w.pick),'[]'::jsonb)
     FROM (SELECT *,md5(id::text||':'||p_period::text) AS pick FROM mine WHERE category<>'muzik' AND status='bekliyor'
       ORDER BY md5(id::text||':'||p_period::text) LIMIT 3) w),
  'last_year',(SELECT jsonb_build_object('title',title,'category',category,'rating',rating)
     FROM mine WHERE category<>'muzik' AND fin>=ly_start AND fin<ly_end ORDER BY rating DESC NULLS LAST,fin DESC,id DESC LIMIT 1)
 ) INTO result;
 RETURN result;
END; $$;

-- Zamanı gelen mektupları hazırlar. Aynı mektup iki kez oluşmaz; sunucu o an kapalıysa
-- mektup anından sonraki 3 gün içinde yine hazırlanır. Her çağrı en fazla 200 kişilik hazırlar;
-- kalanlar bir sonraki dakikada hazırlanır.
CREATE FUNCTION collection.deliver_letters_at(p_now timestamptz) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE v_month date:=date_trunc('month',p_now AT TIME ZONE 'Europe/Istanbul')::date; v_period date; v_cutoff timestamptz;
 made integer:=0; n integer;
BEGIN
 PERFORM pg_advisory_xact_lock(761117);
 FOREACH v_period IN ARRAY ARRAY[v_month,(v_month-interval '1 month')::date] LOOP
  v_cutoff:=collection.letter_cutoff(v_period);
  IF p_now>=v_cutoff AND p_now<v_cutoff+interval '3 days' THEN
   WITH made_rows AS (
    INSERT INTO collection.letters(user_id,period,data)
    SELECT u.id,v_period,collection.letter_data(u.id,v_period)
    FROM accounts.users u JOIN collection.profiles p ON p.id=u.id
    WHERE u.disabled_at IS NULL AND u.email_verified_at IS NOT NULL AND p.letter_mode<>'off' AND u.created_at<v_cutoff
      AND NOT EXISTS(SELECT 1 FROM collection.letters l WHERE l.user_id=u.id AND l.period=v_period)
    ORDER BY u.created_at,u.id LIMIT 200
    ON CONFLICT DO NOTHING RETURNING id,user_id,created_at
   )
   INSERT INTO collection.notifications(owner_id,actor_id,kind,letter_id,event_key,created_at)
   SELECT user_id,user_id,'letter',id,'letter:'||to_char(v_period,'YYYY-MM'),created_at FROM made_rows
   ON CONFLICT DO NOTHING;
   GET DIAGNOSTICS n=ROW_COUNT; made:=made+n;
  END IF;
 END LOOP;
 RETURN made;
END; $$;
CREATE FUNCTION collection.deliver_due_letters() RETURNS integer
LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$ SELECT collection.deliver_letters_at(now()); $$;

CREATE FUNCTION collection.letters(p_session text,p_operation text,p_data jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session); l collection.letters; mode text;
BEGIN
 IF p_operation='settings' THEN
   SELECT letter_mode INTO mode FROM collection.profiles WHERE id=actor;
   RETURN jsonb_build_object('mode',mode);
 ELSIF p_operation='settings-save' THEN
   IF p_data->>'mode' IS NULL OR p_data->>'mode' NOT IN ('both','site','off') THEN
     RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz mektup ayarı.';
   END IF;
   UPDATE collection.profiles SET letter_mode=p_data->>'mode' WHERE id=actor;
   RETURN jsonb_build_object('mode',p_data->>'mode');
 ELSIF p_operation='latest' THEN
   SELECT * INTO l FROM collection.letters WHERE user_id=actor ORDER BY period DESC LIMIT 1;
   -- Ana sayfadaki zarf, açılmadıysa ya da son 7 gün içinde geldiyse görünür.
   IF NOT FOUND OR (l.opened_at IS NOT NULL AND l.created_at<now()-interval '7 days') THEN RETURN jsonb_build_object('letter',NULL); END IF;
 ELSIF p_operation IN ('get','open') THEN
   SELECT * INTO l FROM collection.letters WHERE id=(p_data->>'id')::bigint AND user_id=actor;
   IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='Mektup bulunamadı.'; END IF;
   IF p_operation='open' THEN
     UPDATE collection.letters SET opened_at=coalesce(opened_at,now()) WHERE id=l.id RETURNING * INTO l;
     UPDATE collection.notifications SET read_at=coalesce(read_at,now()) WHERE letter_id=l.id AND owner_id=actor;
   END IF;
 ELSE RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz işlem.';
 END IF;
 RETURN jsonb_build_object('letter',jsonb_build_object('id',l.id::text,'period',to_char(l.period,'YYYY-MM'),
   'data',l.data,'created_at',l.created_at,'opened_at',l.opened_at));
END; $$;

-- Bildirim görünürlüğü: mektup bildirimi her zaman sahibine görünür.
CREATE OR REPLACE FUNCTION collection.notification_visible(p_actor uuid,p_item bigint,p_friendship uuid,p_kind text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT CASE WHEN p_kind='letter' THEN true WHEN p_friendship IS NOT NULL THEN EXISTS(
   SELECT 1 FROM collection.friendships f JOIN accounts.users a ON a.id=f.requester_id JOIN accounts.users b ON b.id=f.recipient_id
   WHERE f.id=p_friendship AND p_actor IN (f.requester_id,f.recipient_id) AND a.disabled_at IS NULL AND b.disabled_at IS NULL)
 ELSE EXISTS(SELECT 1 FROM collection.items i JOIN accounts.users u ON u.id=i.user_id JOIN collection.profiles p ON p.id=i.user_id
   WHERE i.id=p_item AND u.disabled_at IS NULL AND u.email_verified_at IS NOT NULL AND
   (i.user_id=p_actor OR (p_kind='reaction' AND p.is_public) OR EXISTS(SELECT 1 FROM collection.friendships f WHERE f.status='accepted' AND
     least(f.requester_id,f.recipient_id)=least(p_actor,i.user_id) AND greatest(f.requester_id,f.recipient_id)=greatest(p_actor,i.user_id)))) END;
$$;

-- Bildirim listesi: mektup bildirimleri dönemlerini ('2026-12') de taşır.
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
     r.letter_id::text AS letter_id,to_char(l.period,'YYYY-MM') AS period
   FROM collection.notifications r LEFT JOIN collection.items i ON i.id=r.item_id LEFT JOIN collection.comments cm ON cm.id=r.comment_id
   LEFT JOIN collection.profiles p ON p.id=r.actor_id LEFT JOIN collection.letters l ON l.id=r.letter_id
   WHERE r.owner_id=actor AND (before_id=0 OR r.id<before_id) AND collection.notification_visible(actor,r.item_id,r.friendship_id,r.kind)
   ORDER BY r.id DESC LIMIT 30
 ) q;
 RETURN jsonb_build_object('unread',unread,'entries',result);
END; $$;

REVOKE ALL ON FUNCTION collection.track_finished(),collection.item_finished_moment(text,timestamptz,date,timestamptz),
 collection.letter_cutoff(date),collection.letter_data(uuid,date),collection.deliver_letters_at(timestamptz),
 collection.deliver_due_letters(),collection.letters(text,text,jsonb) FROM PUBLIC,collection_app;
GRANT EXECUTE ON FUNCTION collection.letters(text,text,jsonb),collection.deliver_due_letters() TO collection_app;
