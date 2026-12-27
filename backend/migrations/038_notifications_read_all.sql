-- Bildirimlerde "Hepsini gördüm": tek seferde bütün bildirimleri okundu yapar (read_all).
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
