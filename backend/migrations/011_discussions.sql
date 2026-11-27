-- Independent database only. Votes and anonymous identities are never table-readable by the app.
CREATE TABLE collection.item_reactions (
 item_id bigint REFERENCES collection.items(id) ON DELETE CASCADE,
 voter_id uuid REFERENCES accounts.users(id) ON DELETE CASCADE,
 reaction smallint NOT NULL CHECK(reaction IN (-1,1)), PRIMARY KEY(item_id,voter_id)
);
CREATE TABLE collection.comments (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 item_id bigint NOT NULL REFERENCES collection.items(id) ON DELETE CASCADE,
 author_id uuid REFERENCES accounts.users(id) ON DELETE SET NULL,
 parent_id bigint REFERENCES collection.comments(id) ON DELETE CASCADE,
 body text, anonymous boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz
);
CREATE INDEX comments_item_thread ON collection.comments(item_id,(coalesce(parent_id,id)),id);
CREATE INDEX comments_author ON collection.comments(author_id,id DESC);
CREATE TABLE collection.comment_reactions (
 comment_id bigint REFERENCES collection.comments(id) ON DELETE CASCADE,
 voter_id uuid REFERENCES accounts.users(id) ON DELETE CASCADE,
 reaction smallint NOT NULL CHECK(reaction IN (-1,1)), PRIMARY KEY(comment_id,voter_id)
);
ALTER TABLE collection.item_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE collection.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE collection.comment_reactions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON collection.item_reactions,collection.comments,collection.comment_reactions FROM PUBLIC,collection_app;
REVOKE ALL ON SEQUENCE collection.comments_id_seq FROM PUBLIC,collection_app;

CREATE FUNCTION collection.discussion_access(p_actor uuid,p_item bigint,p_friend boolean) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE owner_id uuid; visible boolean; connected boolean:=false;
BEGIN
 SELECT user_id INTO owner_id FROM collection.items WHERE id=p_item FOR SHARE;
 IF owner_id IS NULL THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='İçerik bulunamadı.'; END IF;
 SELECT p.is_public INTO visible FROM collection.profiles p JOIN accounts.users u ON u.id=p.id
   WHERE p.id=owner_id AND u.disabled_at IS NULL AND u.email_verified_at IS NOT NULL FOR SHARE OF p;
 IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='İçerik bulunamadı.'; END IF;
 IF p_actor=owner_id THEN RETURN owner_id; END IF;
 PERFORM 1 FROM collection.friendships WHERE status='accepted' AND
   least(requester_id,recipient_id)=least(p_actor,owner_id) AND greatest(requester_id,recipient_id)=greatest(p_actor,owner_id) FOR SHARE;
 connected:=FOUND;
 IF NOT connected AND (p_friend OR NOT visible) THEN
   RAISE EXCEPTION USING ERRCODE='P0403',MESSAGE='Bu işlem için içerik sahibiyle arkadaş olmalısın.';
 END IF;
 RETURN owner_id;
END;
$$;

-- Explicit projection: never serialize the comments row containing author_id.
CREATE FUNCTION collection.comment_view(p_actor uuid,p_owner uuid,p_id bigint) RETURNS jsonb
LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$
 SELECT jsonb_build_object('id',c.id::text,'item_id',c.item_id::text,'parent_id',c.parent_id::text,
   'thread_id',coalesce(c.parent_id,c.id)::text,'body',c.body,'anonymous',c.anonymous,'created_at',c.created_at,
   'profile_id',CASE WHEN NOT c.anonymous THEN p.id END,
   'username',CASE WHEN NOT c.anonymous THEN p.username END,
   'display_name',CASE WHEN NOT c.anonymous THEN p.display_name END,
   'own',c.author_id=p_actor,'can_delete',c.author_id=p_actor OR p_owner=p_actor,
   'likes',(SELECT count(*) FROM collection.comment_reactions WHERE comment_id=c.id AND reaction=1),
   'dislikes',(SELECT count(*) FROM collection.comment_reactions WHERE comment_id=c.id AND reaction=-1),
   'my_reaction',(SELECT reaction FROM collection.comment_reactions WHERE comment_id=c.id AND voter_id=p_actor))
 FROM collection.comments c LEFT JOIN collection.profiles p ON p.id=c.author_id
 WHERE c.id=p_id AND c.deleted_at IS NULL AND c.author_id IS NOT NULL;
$$;

CREATE FUNCTION collection.discussion(p_session text,p_operation text,p_data jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session); owner_id uuid; item bigint; cid bigint;
 entry collection.comments; parent collection.comments; clean text; vote integer; result jsonb;
 cursor_root bigint:=coalesce((p_data->>'after_thread')::bigint,0);
 cursor_id bigint:=coalesce((p_data->>'after_id')::bigint,0); last_root bigint; last_id bigint;
 ids bigint[];
BEGIN
 IF p_operation='summary' THEN
   SELECT array_agg(value::bigint) INTO ids FROM jsonb_array_elements_text(p_data->'item_ids');
   IF coalesce(cardinality(ids),0)>100 THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Çok fazla içerik.'; END IF;
   SELECT coalesce(jsonb_agg(jsonb_build_object('item_id',i.id::text,
     'likes',(SELECT count(*) FROM collection.item_reactions r WHERE r.item_id=i.id AND reaction=1),
     'dislikes',(SELECT count(*) FROM collection.item_reactions r WHERE r.item_id=i.id AND reaction=-1),
     'my_reaction',(SELECT reaction FROM collection.item_reactions r WHERE r.item_id=i.id AND voter_id=actor),
     'can_react',i.user_id<>actor AND q.connected,'can_comment',i.user_id=actor OR q.connected,
     'comments',CASE WHEN i.user_id=actor OR q.connected THEN (SELECT count(*) FROM collection.comments c WHERE c.item_id=i.id AND deleted_at IS NULL AND author_id IS NOT NULL) ELSE NULL END
   )),'[]'::jsonb) INTO result
   FROM collection.items i JOIN collection.profiles p ON p.id=i.user_id JOIN accounts.users u ON u.id=i.user_id
   CROSS JOIN LATERAL (SELECT EXISTS(SELECT 1 FROM collection.friendships f WHERE f.status='accepted' AND
     least(f.requester_id,f.recipient_id)=least(actor,i.user_id) AND greatest(f.requester_id,f.recipient_id)=greatest(actor,i.user_id)) AS connected) q
   WHERE i.id=ANY(ids) AND u.disabled_at IS NULL AND u.email_verified_at IS NOT NULL AND (i.user_id=actor OR p.is_public OR q.connected);
   RETURN jsonb_build_object('entries',result);
 ELSIF p_operation='mine' THEN
   SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO result FROM (
     SELECT c.id::text,c.item_id::text,c.body,c.anonymous,c.created_at,i.title
     FROM collection.comments c JOIN collection.items i ON i.id=c.item_id
     WHERE c.author_id=actor AND c.deleted_at IS NULL AND (cursor_id=0 OR c.id<cursor_id)
     ORDER BY c.id DESC LIMIT 30
   ) q;
   RETURN jsonb_build_object('entries',result);
 END IF;
 IF p_operation IN ('delete','comment_vote') THEN
   cid:=(p_data->>'comment_id')::bigint;
   SELECT item_id INTO item FROM collection.comments WHERE id=cid;
 ELSE item:=(p_data->>'item_id')::bigint; END IF;
 IF p_operation='delete' THEN
   -- Authors retain deletion rights even after unfriending or a privacy change.
   SELECT user_id INTO owner_id FROM collection.items WHERE id=item FOR SHARE;
   SELECT * INTO entry FROM collection.comments WHERE id=cid FOR UPDATE;
   IF NOT FOUND OR (entry.author_id IS DISTINCT FROM actor AND owner_id IS DISTINCT FROM actor) THEN
     RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='Silinecek yorum bulunamadı.';
   END IF;
   UPDATE collection.comments SET body=NULL,deleted_at=now() WHERE id=cid AND deleted_at IS NULL;
   DELETE FROM collection.comment_reactions WHERE comment_id=cid;
   RETURN jsonb_build_object('ok',true);
 END IF;
 owner_id:=collection.discussion_access(actor,item,true);
 IF p_operation='list' THEN
   IF cursor_root<0 OR cursor_id<0 THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz sayfa.'; END IF;
   SELECT coalesce(jsonb_agg(collection.comment_view(actor,owner_id,q.id) ORDER BY q.root,q.id),'[]'::jsonb)
     INTO result FROM (SELECT id,coalesce(parent_id,id) AS root FROM collection.comments
       WHERE item_id=item AND deleted_at IS NULL AND author_id IS NOT NULL
       AND (coalesce(parent_id,id),id)>(cursor_root,cursor_id) ORDER BY coalesce(parent_id,id),id LIMIT 50) q;
   last_root:=coalesce((result->-1->>'thread_id')::bigint,cursor_root); last_id:=coalesce((result->-1->>'id')::bigint,cursor_id);
   RETURN jsonb_build_object('entries',result,'after_thread',last_root::text,'after_id',last_id::text,
     'has_more',EXISTS(SELECT 1 FROM collection.comments WHERE item_id=item AND deleted_at IS NULL AND author_id IS NOT NULL
       AND (coalesce(parent_id,id),id)>(last_root,last_id)));
 ELSIF p_operation='add' THEN
   clean:=regexp_replace(translate(coalesce(p_data->>'body',''),chr(160)||chr(65279)||chr(8239),'   '),'^[[:space:]]+|[[:space:]]+$','','g');
   IF clean='' THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Yorumunu yaz.'; END IF;
   IF p_data->>'parent_id' IS NOT NULL THEN
     SELECT * INTO parent FROM collection.comments WHERE id=(p_data->>'parent_id')::bigint AND item_id=item FOR SHARE;
     IF NOT FOUND OR parent.deleted_at IS NOT NULL OR parent.author_id IS NULL OR parent.parent_id IS NOT NULL THEN
       RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Yalnızca mevcut ana yoruma yanıt verebilirsin.';
     END IF;
   END IF;
   INSERT INTO collection.comments(item_id,author_id,parent_id,body,anonymous)
     VALUES(item,actor,parent.id,clean,coalesce((p_data->>'anonymous')::boolean,false)) RETURNING id INTO cid;
   RETURN jsonb_build_object('entry',collection.comment_view(actor,owner_id,cid));
 ELSIF p_operation IN ('item_vote','comment_vote') THEN
   vote:=(p_data->>'reaction')::integer;
   IF vote IS NOT NULL AND vote NOT IN (-1,1) THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz tepki.'; END IF;
   IF p_operation='item_vote' THEN
     IF owner_id=actor THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Kendi içeriğine tepki veremezsin.'; END IF;
     IF vote IS NULL THEN DELETE FROM collection.item_reactions WHERE item_id=item AND voter_id=actor;
     ELSE INSERT INTO collection.item_reactions VALUES(item,actor,vote) ON CONFLICT(item_id,voter_id) DO UPDATE SET reaction=excluded.reaction; END IF;
     RETURN collection.discussion(p_session,'summary',jsonb_build_object('item_ids',jsonb_build_array(item::text)));
   ELSE
     SELECT * INTO entry FROM collection.comments WHERE id=cid FOR UPDATE;
     IF NOT FOUND OR entry.deleted_at IS NOT NULL OR entry.author_id IS NULL THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='Yorum bulunamadı.'; END IF;
     IF entry.author_id=actor THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Kendi yorumuna tepki veremezsin.'; END IF;
     IF vote IS NULL THEN DELETE FROM collection.comment_reactions WHERE comment_id=cid AND voter_id=actor;
     ELSE INSERT INTO collection.comment_reactions VALUES(cid,actor,vote) ON CONFLICT(comment_id,voter_id) DO UPDATE SET reaction=excluded.reaction; END IF;
     RETURN jsonb_build_object('entry',collection.comment_view(actor,owner_id,cid));
   END IF;
 END IF;
 RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz işlem.';
END;
$$;
REVOKE ALL ON FUNCTION collection.discussion_access(uuid,bigint,boolean),collection.comment_view(uuid,uuid,bigint),collection.discussion(text,text,jsonb) FROM PUBLIC,collection_app;
GRANT EXECUTE ON FUNCTION collection.discussion(text,text,jsonb) TO collection_app;
