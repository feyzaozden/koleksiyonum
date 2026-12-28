-- Yorum şikâyetleri ve istenmeyen sözcükler. Şikâyet, yöneticilere bildirim olarak da düşer.
CREATE TABLE collection.comment_reports (
 comment_id bigint NOT NULL REFERENCES collection.comments(id) ON DELETE CASCADE,
 reporter_id uuid NOT NULL REFERENCES accounts.users(id) ON DELETE CASCADE,
 reason text NOT NULL CHECK(reason IN ('insult','spoiler','spam','other')),
 created_at timestamptz NOT NULL DEFAULT now(), resolved_at timestamptz,
 PRIMARY KEY(comment_id,reporter_id)
);
CREATE INDEX comment_reports_open ON collection.comment_reports(created_at) WHERE resolved_at IS NULL;
CREATE TABLE collection.blocked_words (word text PRIMARY KEY CHECK(length(word) BETWEEN 2 AND 41));
ALTER TABLE collection.comment_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE collection.blocked_words ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON collection.comment_reports,collection.blocked_words FROM PUBLIC,collection_app;
-- Başlangıç listesi. Depo herkese açık olduğu için sözcükler açık yazılmadı; Admin → Yorum denetimi'nde okunur ve değiştirilir.
INSERT INTO collection.blocked_words(word)
 SELECT regexp_split_to_table(convert_from(decode('YW1jxLFrKgphbWsKYW1rb3kqCmFtcQphbcSxbmEqCmFtxLFuYWtvKgphcQpiaXRjaCoKY3VudCoKZmFnZ290KgpmdWNrKgpnYXZhdCoKZ8O2dApnw7Z0bGVrKgpnw7Z0dmVyZW4qCmfDtnTDvApnw7Z0w7xuCmfDtnTDvG5lCmlibmUqCm1vdGhlcmZ1Y2sqCm5pZ2dhKgpuaWdnZXIqCm9yb3NidSoKb3Jvc3B1KgpvcnVzcHUqCm/DpwpwZXpldmVuZyoKcGV6ZXZlbmsqCnBpw6cKcGnDp2kKcGnDp2luCnBpw6dsZXIqCnBpw6dsaWsqCnB1xZ90KgpzaWtlcioKc2lrZXkqCnNpa2lrKgpzaWtpbSoKc2lracWfKgpzaWt0aXIqCnNpa3RpxJ8qCnlhcnJhayoKeWFycmHEnyo=','base64'),'UTF8'),'\n');

ALTER TABLE collection.notifications DROP CONSTRAINT notifications_kind_check;
ALTER TABLE collection.notifications ADD CONSTRAINT notifications_kind_check
 CHECK(kind IN ('reaction','comment','reply','comment_reaction','friend_request','friend','letter','year_summary','report'));

-- Yalnızca yorum yazılırken sunucunun okuduğu liste.
CREATE FUNCTION collection.blocked_word_list() RETURNS text[]
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$ SELECT coalesce(array_agg(word),'{}') FROM collection.blocked_words; $$;

CREATE FUNCTION collection.report_comment(p_session text,p_comment bigint,p_reason text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session); c collection.comments;
BEGIN
 SELECT * INTO c FROM collection.comments WHERE id=p_comment AND deleted_at IS NULL FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='Yorum bulunamadı.'; END IF;
 -- Yalnızca yorumu görebilen kişi şikâyet edebilir.
 PERFORM collection.discussion_access(actor,c.item_id,true);
 IF c.author_id=actor THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Kendi yorumunu şikâyet edemezsin.'; END IF;
 INSERT INTO collection.comment_reports(comment_id,reporter_id,reason) VALUES(c.id,actor,p_reason) ON CONFLICT DO NOTHING;
 -- Aynı yorum için yöneticiye tek bildirim gider.
 IF FOUND THEN
  INSERT INTO collection.notifications(owner_id,actor_id,kind,item_id,comment_id,event_key)
   SELECT a.user_id,actor,'report',c.item_id,c.id,'report:'||c.id FROM collection.admins a WHERE a.user_id<>actor
   ON CONFLICT ON CONSTRAINT notifications_owner_id_event_key_key DO NOTHING;
 END IF;
 RETURN jsonb_build_object('ok',true);
END; $$;

CREATE FUNCTION collection.comment_reports(p_session text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session);
BEGIN
 IF NOT EXISTS(SELECT 1 FROM collection.admins WHERE user_id=actor) THEN RAISE EXCEPTION USING ERRCODE='P0403',MESSAGE='Bu işlem için yetkin yok.'; END IF;
 -- Anonim yorumun yazarı yöneticiye de söylenmez.
 RETURN jsonb_build_object('entries',(SELECT coalesce(jsonb_agg(to_jsonb(q) ORDER BY q.last_at DESC,q.comment_id DESC),'[]'::jsonb) FROM (
  SELECT c.id::text AS comment_id,c.body,c.anonymous,c.created_at,i.title,i.category,
   CASE WHEN NOT c.anonymous THEN p.username END AS username,c.author_id IS NULL AND NOT c.anonymous AS removed,
   count(*) AS total,max(r.created_at) AS last_at,array_agg(DISTINCT r.reason ORDER BY r.reason) AS reasons
  FROM collection.comment_reports r JOIN collection.comments c ON c.id=r.comment_id JOIN collection.items i ON i.id=c.item_id
  LEFT JOIN collection.profiles p ON p.id=c.author_id
  WHERE r.resolved_at IS NULL AND c.deleted_at IS NULL
  GROUP BY c.id,i.id,p.username ORDER BY max(r.created_at) DESC LIMIT 100) q));
END; $$;

CREATE FUNCTION collection.resolve_reports(p_session text,p_comment bigint,p_remove boolean) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session);
BEGIN
 IF NOT EXISTS(SELECT 1 FROM collection.admins WHERE user_id=actor) THEN RAISE EXCEPTION USING ERRCODE='P0403',MESSAGE='Bu işlem için yetkin yok.'; END IF;
 -- Yönetici yalnızca şikâyet edilmiş bir yorumu kaldırabilir.
 PERFORM 1 FROM collection.comment_reports WHERE comment_id=p_comment AND resolved_at IS NULL FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='Bu şikâyet artık açık değil.'; END IF;
 IF p_remove THEN
  UPDATE collection.comments SET body=NULL,deleted_at=now() WHERE id=p_comment AND deleted_at IS NULL;
  DELETE FROM collection.comment_reactions WHERE comment_id=p_comment;
 END IF;
 UPDATE collection.comment_reports SET resolved_at=now() WHERE comment_id=p_comment AND resolved_at IS NULL;
 DELETE FROM collection.notifications WHERE comment_id=p_comment AND kind='report';
 RETURN jsonb_build_object('ok',true);
END; $$;

-- p_words boşsa listeyi okur, doluysa listeyi bununla değiştirir.
CREATE FUNCTION collection.manage_blocked_words(p_session text,p_words text[]) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session);
BEGIN
 IF NOT EXISTS(SELECT 1 FROM collection.admins WHERE user_id=actor) THEN RAISE EXCEPTION USING ERRCODE='P0403',MESSAGE='Bu işlem için yetkin yok.'; END IF;
 IF p_words IS NOT NULL THEN
  IF cardinality(p_words)>500 THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='En fazla 500 sözcük yazılabilir.'; END IF;
  DELETE FROM collection.blocked_words WHERE word<>ALL(p_words);
  INSERT INTO collection.blocked_words(word) SELECT DISTINCT unnest(p_words) ON CONFLICT DO NOTHING;
 END IF;
 RETURN jsonb_build_object('words',(SELECT coalesce(jsonb_agg(word ORDER BY word),'[]'::jsonb) FROM collection.blocked_words));
END; $$;

-- Şikâyet bildirimi yalnızca yöneticiye görünür.
CREATE OR REPLACE FUNCTION collection.notification_visible(p_actor uuid,p_item bigint,p_friendship uuid,p_kind text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT CASE WHEN p_kind IN ('letter','year_summary') THEN true
   WHEN p_kind='report' THEN EXISTS(SELECT 1 FROM collection.admins WHERE user_id=p_actor)
   WHEN p_friendship IS NOT NULL THEN EXISTS(
   SELECT 1 FROM collection.friendships f JOIN accounts.users a ON a.id=f.requester_id JOIN accounts.users b ON b.id=f.recipient_id
   WHERE f.id=p_friendship AND p_actor IN (f.requester_id,f.recipient_id) AND a.disabled_at IS NULL AND b.disabled_at IS NULL)
 ELSE EXISTS(SELECT 1 FROM collection.items i JOIN accounts.users u ON u.id=i.user_id JOIN collection.profiles p ON p.id=i.user_id
   WHERE i.id=p_item AND u.disabled_at IS NULL AND u.email_verified_at IS NOT NULL AND
   (i.user_id=p_actor OR (p_kind='reaction' AND p.is_public) OR EXISTS(SELECT 1 FROM collection.friendships f WHERE f.status='accepted' AND
     least(f.requester_id,f.recipient_id)=least(p_actor,i.user_id) AND greatest(f.requester_id,f.recipient_id)=greatest(p_actor,i.user_id)))) END;
$$;

CREATE OR REPLACE FUNCTION collection.notifications(p_session text,p_operation text,p_data jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session); n collection.notifications; result jsonb; unread bigint;
 before_id bigint:=coalesce((p_data->>'before_id')::bigint,0); item jsonb; c collection.comments;
BEGIN
 IF p_operation='read' THEN
   UPDATE collection.notifications SET read_at=coalesce(read_at,now()) WHERE id=(p_data->>'id')::bigint AND owner_id=actor;
   IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='Bildirim bulunamadı.'; END IF;
   RETURN jsonb_build_object('ok',true);
 ELSIF p_operation='read_all' THEN
   -- "Hepsini gördüm": kişinin okunmamış bütün bildirimleri okundu olur.
   UPDATE collection.notifications SET read_at=now() WHERE owner_id=actor AND read_at IS NULL;
   GET DIAGNOSTICS unread = ROW_COUNT;
   RETURN jsonb_build_object('ok',true,'marked',unread);
 ELSIF p_operation='target' THEN
   SELECT * INTO n FROM collection.notifications WHERE id=(p_data->>'id')::bigint AND owner_id=actor;
   IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='Bildirim bulunamadı.'; END IF;
   IF n.kind='report' THEN RETURN jsonb_build_object('kind','report'); END IF;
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
REVOKE ALL ON FUNCTION collection.blocked_word_list(),collection.report_comment(text,bigint,text),collection.comment_reports(text),
 collection.resolve_reports(text,bigint,boolean),collection.manage_blocked_words(text,text[]) FROM PUBLIC,collection_app;
GRANT EXECUTE ON FUNCTION collection.blocked_word_list(),collection.report_comment(text,bigint,text),collection.comment_reports(text),
 collection.resolve_reports(text,bigint,boolean),collection.manage_blocked_words(text,text[]) TO collection_app;
