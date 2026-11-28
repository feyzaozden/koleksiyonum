CREATE TABLE collection.notifications (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 owner_id uuid NOT NULL REFERENCES accounts.users(id) ON DELETE CASCADE,
 actor_id uuid NOT NULL REFERENCES accounts.users(id) ON DELETE CASCADE,
 kind text NOT NULL CHECK(kind IN ('reaction','comment','reply','comment_reaction','friend_request','friend')),
 item_id bigint REFERENCES collection.items(id) ON DELETE CASCADE,
 comment_id bigint REFERENCES collection.comments(id) ON DELETE CASCADE,
 friendship_id uuid REFERENCES collection.friendships(id) ON DELETE CASCADE,
 reaction smallint CHECK(reaction IN (-1,1)),
 event_key text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),read_at timestamptz,
 UNIQUE(owner_id,event_key)
);
CREATE INDEX notifications_owner_page ON collection.notifications(owner_id,id DESC);
ALTER TABLE collection.notifications ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON collection.notifications FROM PUBLIC,collection_app;
REVOKE ALL ON SEQUENCE collection.notifications_id_seq FROM PUBLIC,collection_app;

CREATE FUNCTION collection.notify_event() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE owner_id uuid; parent_author uuid; item bigint; c collection.comments;
BEGIN
 IF TG_TABLE_NAME='item_reactions' THEN
   SELECT user_id INTO owner_id FROM collection.items WHERE id=NEW.item_id;
   IF owner_id<>NEW.voter_id THEN
     INSERT INTO collection.notifications(owner_id,actor_id,kind,item_id,reaction,event_key)
       VALUES(owner_id,NEW.voter_id,'reaction',NEW.item_id,NEW.reaction,'item:'||NEW.item_id||':'||NEW.voter_id)
       ON CONFLICT ON CONSTRAINT notifications_owner_id_event_key_key DO UPDATE SET reaction=excluded.reaction;
   END IF;
 ELSIF TG_TABLE_NAME='comment_reactions' THEN
   SELECT * INTO c FROM collection.comments WHERE id=NEW.comment_id;
   IF c.author_id IS NOT NULL AND c.author_id<>NEW.voter_id AND c.deleted_at IS NULL THEN
     INSERT INTO collection.notifications(owner_id,actor_id,kind,item_id,comment_id,reaction,event_key)
       VALUES(c.author_id,NEW.voter_id,'comment_reaction',c.item_id,c.id,NEW.reaction,'comment-vote:'||c.id||':'||NEW.voter_id)
       ON CONFLICT ON CONSTRAINT notifications_owner_id_event_key_key DO UPDATE SET reaction=excluded.reaction;
   END IF;
 ELSIF TG_TABLE_NAME='comments' THEN
   IF TG_OP='UPDATE' THEN
     IF NEW.deleted_at IS NOT NULL THEN DELETE FROM collection.notifications WHERE comment_id=NEW.id; END IF;
     RETURN NEW;
   END IF;
   SELECT user_id INTO owner_id FROM collection.items WHERE id=NEW.item_id;
   IF NEW.author_id<>owner_id THEN
     INSERT INTO collection.notifications(owner_id,actor_id,kind,item_id,comment_id,event_key)
       VALUES(owner_id,NEW.author_id,'comment',NEW.item_id,NEW.id,'comment:'||NEW.id);
   END IF;
   SELECT author_id INTO parent_author FROM collection.comments WHERE id=NEW.parent_id AND deleted_at IS NULL;
   IF parent_author IS NOT NULL AND parent_author<>NEW.author_id AND parent_author<>owner_id THEN
     INSERT INTO collection.notifications(owner_id,actor_id,kind,item_id,comment_id,event_key)
       VALUES(parent_author,NEW.author_id,'reply',NEW.item_id,NEW.id,'reply:'||NEW.id);
   END IF;
 ELSIF TG_TABLE_NAME='friendships' THEN
   IF TG_OP='INSERT' THEN
     INSERT INTO collection.notifications(owner_id,actor_id,kind,friendship_id,event_key)
       VALUES(NEW.recipient_id,NEW.requester_id,CASE WHEN NEW.status='pending' THEN 'friend_request' ELSE 'friend' END,
         NEW.id,'friendship:'||NEW.id);
   ELSIF OLD.status='pending' AND NEW.status='accepted' THEN
     -- The recipient explicitly accepted (including sending a reciprocal request).
     DELETE FROM collection.notifications WHERE friendship_id=NEW.id AND kind='friend_request';
     INSERT INTO collection.notifications(owner_id,actor_id,kind,friendship_id,event_key)
       VALUES(NEW.requester_id,NEW.recipient_id,'friend',NEW.id,'friendship:'||NEW.id) ON CONFLICT DO NOTHING;
   END IF;
 END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER notify_reaction AFTER INSERT OR UPDATE ON collection.item_reactions FOR EACH ROW EXECUTE FUNCTION collection.notify_event();
CREATE TRIGGER notify_comment_reaction AFTER INSERT OR UPDATE ON collection.comment_reactions FOR EACH ROW EXECUTE FUNCTION collection.notify_event();
CREATE TRIGGER notify_comment AFTER INSERT OR UPDATE ON collection.comments FOR EACH ROW EXECUTE FUNCTION collection.notify_event();
CREATE TRIGGER notify_friendship AFTER INSERT OR UPDATE ON collection.friendships FOR EACH ROW EXECUTE FUNCTION collection.notify_event();

CREATE FUNCTION collection.notification_visible(p_actor uuid,p_item bigint,p_friendship uuid,p_kind text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT CASE WHEN p_friendship IS NOT NULL THEN EXISTS(
   SELECT 1 FROM collection.friendships f JOIN accounts.users a ON a.id=f.requester_id JOIN accounts.users b ON b.id=f.recipient_id
   WHERE f.id=p_friendship AND p_actor IN (f.requester_id,f.recipient_id) AND a.disabled_at IS NULL AND b.disabled_at IS NULL)
 ELSE EXISTS(SELECT 1 FROM collection.items i JOIN accounts.users u ON u.id=i.user_id JOIN collection.profiles p ON p.id=i.user_id
   WHERE i.id=p_item AND u.disabled_at IS NULL AND u.email_verified_at IS NOT NULL AND
   (i.user_id=p_actor OR (p_kind='reaction' AND p.is_public) OR EXISTS(SELECT 1 FROM collection.friendships f WHERE f.status='accepted' AND
     least(f.requester_id,f.recipient_id)=least(p_actor,i.user_id) AND greatest(f.requester_id,f.recipient_id)=greatest(p_actor,i.user_id)))) END;
$$;

CREATE FUNCTION collection.notifications(p_session text,p_operation text,p_data jsonb) RETURNS jsonb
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
     CASE WHEN r.kind IN ('friend','friend_request') OR (r.kind IN ('comment','reply') AND NOT cm.anonymous) THEN p.id END AS profile_id
   FROM collection.notifications r LEFT JOIN collection.items i ON i.id=r.item_id LEFT JOIN collection.comments cm ON cm.id=r.comment_id
   LEFT JOIN collection.profiles p ON p.id=r.actor_id
   WHERE r.owner_id=actor AND (before_id=0 OR r.id<before_id) AND collection.notification_visible(actor,r.item_id,r.friendship_id,r.kind)
   ORDER BY r.id DESC LIMIT 30
 ) q;
 RETURN jsonb_build_object('unread',unread,'entries',result);
END;
$$;
REVOKE ALL ON FUNCTION collection.notify_event(),collection.notification_visible(uuid,bigint,uuid,text),collection.notifications(text,text,jsonb) FROM PUBLIC,collection_app;
GRANT EXECUTE ON FUNCTION collection.notifications(text,text,jsonb) TO collection_app;
