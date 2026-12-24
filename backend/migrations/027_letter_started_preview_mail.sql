-- Aylık mektup, ikinci adım: başlanan içerikler, yönetici önizlemesi, e-posta ve tek tıkla abonelikten çıkma.

-- Bir içeriğin "devam ediyor" yapıldığı an. "Bekliyor"a dönerse silinir; bitirilince korunur.
ALTER TABLE collection.items ADD COLUMN started_at timestamptz;
CREATE FUNCTION collection.track_started() RETURNS trigger
LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NEW.status='devam' AND NEW.started_at IS NULL THEN NEW.started_at:=now();
 ELSIF NEW.status='bekliyor' THEN NEW.started_at:=NULL; END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER items_track_started BEFORE INSERT OR UPDATE OF status ON collection.items
 FOR EACH ROW EXECUTE FUNCTION collection.track_started();

-- Başlama anı: bitirme anıyla aynı kural. Elle girilen başlangıç tarihi önceliklidir.
CREATE FUNCTION collection.item_started_moment(p_status text,p_started timestamptz,p_start date) RETURNS timestamptz
LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT CASE WHEN p_status NOT IN ('devam','bitti') THEN NULL
  WHEN p_started IS NOT NULL AND (p_start IS NULL OR p_start=(p_started AT TIME ZONE 'Europe/Istanbul')::date) THEN p_started
  WHEN p_start IS NOT NULL THEN p_start::timestamp AT TIME ZONE 'Europe/Istanbul'
  ELSE NULL END;
$$;

-- E-posta dili sunucuda da saklanır (dil seçimi tarayıcıda yapılır, site açılınca buraya yazılır).
ALTER TABLE collection.profiles ADD COLUMN lang text NOT NULL DEFAULT 'tr' CHECK(lang IN ('tr','en'));
ALTER TABLE collection.letters ADD COLUMN email_attempts integer NOT NULL DEFAULT 0;

-- Abonelikten çıkma bağlantıları: yalnızca özetleri saklanır; bağlantı giriş yapmadan çalışır.
CREATE TABLE collection.letter_unsubscribe_tokens (
 token_hash text PRIMARY KEY CHECK(token_hash ~ '^[a-f0-9]{64}$'),
 user_id uuid NOT NULL REFERENCES accounts.users(id) ON DELETE CASCADE,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX letter_unsubscribe_tokens_user ON collection.letter_unsubscribe_tokens(user_id);
ALTER TABLE collection.letter_unsubscribe_tokens ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON collection.letter_unsubscribe_tokens FROM PUBLIC,collection_app;

-- Mektup içeriği: 026'daki hâli + "started" (o ay başlananlar).
CREATE OR REPLACE FUNCTION collection.letter_data(p_user uuid,p_period date) RETURNS jsonb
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
   SELECT i.*,collection.item_finished_moment(i.status,i.finished_at,i.end_date,i.added_at) AS fin,
     collection.item_started_moment(i.status,i.started_at,i.start_date) AS began
   FROM collection.items i WHERE i.user_id=p_user
 ), done AS (SELECT * FROM mine WHERE category<>'muzik' AND fin>=w_start AND fin<w_end),
 begun AS (SELECT * FROM mine WHERE category<>'muzik' AND began>=w_start AND began<w_end),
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
  'started',(SELECT jsonb_build_object('total',count(*),'film',count(*) FILTER(WHERE category='film'),
     'dizi',count(*) FILTER(WHERE category='dizi'),'kitap',count(*) FILTER(WHERE category='kitap')) FROM begun),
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

-- Sessiz ay: hiçbir şey bitirilmemiş, başlanmamış, eklenmemiş. Sessiz ayda e-posta gitmez.
CREATE FUNCTION collection.letter_is_quiet(p_data jsonb) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path='' AS $$
 SELECT coalesce((p_data->'finished'->>'total')::int,0)=0 AND coalesce((p_data->'started'->>'total')::int,0)=0
   AND coalesce((p_data->>'added')::int,0)=0 AND coalesce((p_data->>'songs')::int,0)=0;
$$;

CREATE OR REPLACE FUNCTION collection.letters(p_session text,p_operation text,p_data jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session); l collection.letters; pr collection.profiles; v_period date; preview jsonb;
BEGIN
 SELECT * INTO pr FROM collection.profiles WHERE id=actor;
 IF p_operation='settings' THEN
   RETURN jsonb_build_object('mode',pr.letter_mode,'lang',pr.lang,'admin',EXISTS(SELECT 1 FROM collection.admins WHERE user_id=actor));
 ELSIF p_operation='settings-save' THEN
   IF p_data->>'mode' IS NOT NULL AND p_data->>'mode' NOT IN ('both','site','off') OR p_data->>'lang' IS NOT NULL AND p_data->>'lang' NOT IN ('tr','en')
     OR p_data->>'mode' IS NULL AND p_data->>'lang' IS NULL THEN
     RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz mektup ayarı.';
   END IF;
   UPDATE collection.profiles SET letter_mode=coalesce(p_data->>'mode',letter_mode),lang=coalesce(p_data->>'lang',lang) WHERE id=actor RETURNING * INTO pr;
   RETURN jsonb_build_object('mode',pr.letter_mode,'lang',pr.lang);
 ELSIF p_operation IN ('preview','preview-mail') THEN
   -- Yönetici, bu ayın o ana kadarki mektubunu görür. Hiçbir şey kaydedilmez.
   PERFORM 1 FROM collection.admins WHERE user_id=actor;
   IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0403',MESSAGE='Bu işlem için yetkin yok.'; END IF;
   v_period:=date_trunc('month',now() AT TIME ZONE 'Europe/Istanbul')::date;
   preview:=jsonb_build_object('id','preview','preview',true,'period',to_char(v_period,'YYYY-MM'),
     'data',collection.letter_data(actor,v_period),'created_at',now(),'opened_at',NULL);
   IF p_operation='preview' THEN RETURN jsonb_build_object('letter',preview); END IF;
   RETURN jsonb_build_object('letter',preview,'user_id',actor,'name',pr.display_name,'lang',pr.lang,
     'email',(SELECT email FROM accounts.users WHERE id=actor));
 ELSIF p_operation='latest' THEN
   SELECT * INTO l FROM collection.letters WHERE user_id=actor ORDER BY period DESC LIMIT 1;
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

-- E-posta kuyruğu: gönderilmemiş, sessiz olmayan, e-postası açık mektupları en fazla 3 kez dener.
-- Seçilen satırın deneme sayısı hemen artar; aynı mektup aynı anda iki kez seçilmez.
CREATE FUNCTION collection.claim_letter_emails() RETURNS TABLE(letter_id text,user_id uuid,email text,name text,lang text,period text,data jsonb)
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 RETURN QUERY
 WITH picked AS (
   SELECT l.id FROM collection.letters l JOIN accounts.users u ON u.id=l.user_id JOIN collection.profiles p ON p.id=l.user_id
   WHERE l.emailed_at IS NULL AND l.email_attempts<3 AND l.created_at>now()-interval '3 days'
     AND p.letter_mode='both' AND u.disabled_at IS NULL AND u.email_verified_at IS NOT NULL AND NOT collection.letter_is_quiet(l.data)
   ORDER BY l.id LIMIT 20 FOR UPDATE OF l SKIP LOCKED
 ), claimed AS (
   UPDATE collection.letters l SET email_attempts=l.email_attempts+1 FROM picked WHERE l.id=picked.id RETURNING l.*
 )
 SELECT c.id::text,c.user_id,u.email,p.display_name,p.lang,to_char(c.period,'YYYY-MM'),c.data
 FROM claimed c JOIN accounts.users u ON u.id=c.user_id JOIN collection.profiles p ON p.id=c.user_id ORDER BY c.id;
END; $$;
CREATE FUNCTION collection.mark_letter_emailed(p_letter bigint) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$
 UPDATE collection.letters SET emailed_at=coalesce(emailed_at,now()) WHERE id=p_letter;
$$;
CREATE FUNCTION collection.add_letter_unsubscribe_token(p_user uuid,p_hash text) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$
 INSERT INTO collection.letter_unsubscribe_tokens(token_hash,user_id) VALUES(p_hash,p_user) ON CONFLICT DO NOTHING;
$$;
-- Tek tıkla abonelikten çıkma: e-postalar kapanır, mektup sitede gelmeye devam eder.
CREATE FUNCTION collection.unsubscribe_letters(p_hash text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE target uuid;
BEGIN
 SELECT user_id INTO target FROM collection.letter_unsubscribe_tokens WHERE token_hash=p_hash;
 IF target IS NULL THEN RETURN false; END IF;
 UPDATE collection.profiles SET letter_mode='site' WHERE id=target AND letter_mode='both';
 RETURN true;
END; $$;

REVOKE ALL ON FUNCTION collection.track_started(),collection.item_started_moment(text,timestamptz,date),collection.letter_is_quiet(jsonb),
 collection.claim_letter_emails(),collection.mark_letter_emailed(bigint),collection.add_letter_unsubscribe_token(uuid,text),
 collection.unsubscribe_letters(text) FROM PUBLIC,collection_app;
GRANT EXECUTE ON FUNCTION collection.claim_letter_emails(),collection.mark_letter_emailed(bigint),
 collection.add_letter_unsubscribe_token(uuid,text),collection.unsubscribe_letters(text) TO collection_app;
