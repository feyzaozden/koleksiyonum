-- Yazan kişi yorumunu "Spoiler içeriyor" diye işaretleyebilir; arayüz bu yorumu dokununca açar.
-- Aşağıdaki üç işlev önceki tanımlarının (040, 042) aynısıdır; yalnızca spoiler alanı eklendi.
ALTER TABLE collection.comments ADD COLUMN spoiler boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION collection.comment_view(p_actor uuid,p_owner uuid,p_id bigint) RETURNS jsonb
LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$
 SELECT jsonb_build_object('id',c.id::text,'item_id',c.item_id::text,'parent_id',c.parent_id::text,
   'thread_id',coalesce(c.parent_id,c.id)::text,'body',c.body,'anonymous',c.anonymous,'spoiler',c.spoiler,'created_at',c.created_at,
   'profile_id',CASE WHEN NOT c.anonymous THEN p.id END,
   'username',CASE WHEN NOT c.anonymous THEN p.username END,
   'display_name',CASE WHEN NOT c.anonymous THEN p.display_name END,
   'removed',c.author_id IS NULL AND NOT c.anonymous,
   'own',c.author_id IS NOT DISTINCT FROM p_actor,'can_delete',c.author_id IS NOT DISTINCT FROM p_actor OR p_owner=p_actor,
   'likes',(SELECT count(*) FROM collection.comment_reactions WHERE comment_id=c.id AND reaction=1),
   'dislikes',(SELECT count(*) FROM collection.comment_reactions WHERE comment_id=c.id AND reaction=-1),
   'my_reaction',(SELECT reaction FROM collection.comment_reactions WHERE comment_id=c.id AND voter_id=p_actor))
 FROM collection.comments c LEFT JOIN collection.profiles p ON p.id=c.author_id
 WHERE c.id=p_id AND c.deleted_at IS NULL;
$$;

CREATE OR REPLACE FUNCTION collection.discussion(p_session text,p_operation text,p_data jsonb) RETURNS jsonb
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
     'comments',CASE WHEN i.user_id=actor OR q.connected THEN (SELECT count(*) FROM collection.comments c WHERE c.item_id=i.id AND deleted_at IS NULL) ELSE NULL END
   )),'[]'::jsonb) INTO result
   FROM collection.items i JOIN collection.profiles p ON p.id=i.user_id JOIN accounts.users u ON u.id=i.user_id
   CROSS JOIN LATERAL (SELECT EXISTS(SELECT 1 FROM collection.friendships f WHERE f.status='accepted' AND
     least(f.requester_id,f.recipient_id)=least(actor,i.user_id) AND greatest(f.requester_id,f.recipient_id)=greatest(actor,i.user_id)) AS connected) q
   WHERE i.id=ANY(ids) AND u.disabled_at IS NULL AND u.email_verified_at IS NOT NULL AND (i.user_id=actor OR p.is_public OR q.connected);
   RETURN jsonb_build_object('entries',result);
 ELSIF p_operation='mine' THEN
   SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO result FROM (
     SELECT c.id::text,c.item_id::text,c.body,c.anonymous,c.created_at,i.title,i.category,i.user_id::text AS owner_id,i.user_id=actor AS own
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
       WHERE item_id=item AND deleted_at IS NULL
       AND (coalesce(parent_id,id),id)>(cursor_root,cursor_id) ORDER BY coalesce(parent_id,id),id LIMIT 50) q;
   last_root:=coalesce((result->-1->>'thread_id')::bigint,cursor_root); last_id:=coalesce((result->-1->>'id')::bigint,cursor_id);
   RETURN jsonb_build_object('entries',result,'after_thread',last_root::text,'after_id',last_id::text,
     'has_more',EXISTS(SELECT 1 FROM collection.comments WHERE item_id=item AND deleted_at IS NULL
       AND (coalesce(parent_id,id),id)>(last_root,last_id)));
 ELSIF p_operation='add' THEN
   clean:=regexp_replace(translate(coalesce(p_data->>'body',''),chr(160)||chr(65279)||chr(8239),'   '),'^[[:space:]]+|[[:space:]]+$','','g');
   IF clean='' THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Yorumunu yaz.'; END IF;
   IF length(clean)>1000 THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Yorum en fazla 1000 karakter olabilir.'; END IF;
   IF p_data->>'parent_id' IS NOT NULL THEN
     SELECT * INTO parent FROM collection.comments WHERE id=(p_data->>'parent_id')::bigint AND item_id=item FOR SHARE;
     IF NOT FOUND OR parent.deleted_at IS NOT NULL OR parent.parent_id IS NOT NULL THEN
       RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Yalnızca mevcut ana yoruma yanıt verebilirsin.';
     END IF;
   END IF;
   INSERT INTO collection.comments(item_id,author_id,parent_id,body,anonymous,spoiler)
     VALUES(item,actor,parent.id,clean,coalesce((p_data->>'anonymous')::boolean,false),coalesce((p_data->>'spoiler')::boolean,false)) RETURNING id INTO cid;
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
     IF NOT FOUND OR entry.deleted_at IS NOT NULL THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='Yorum bulunamadı.'; END IF;
     IF entry.author_id=actor THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Kendi yorumuna tepki veremezsin.'; END IF;
     IF vote IS NULL THEN DELETE FROM collection.comment_reactions WHERE comment_id=cid AND voter_id=actor;
     ELSE INSERT INTO collection.comment_reactions VALUES(cid,actor,vote) ON CONFLICT(comment_id,voter_id) DO UPDATE SET reaction=excluded.reaction; END IF;
     RETURN jsonb_build_object('entry',collection.comment_view(actor,owner_id,cid));
   END IF;
 END IF;
 RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz işlem.';
END;
$$;

CREATE OR REPLACE FUNCTION collection.my_engagement(p_session text,p_kind text,p_data jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session); result jsonb; total integer;
 page_size constant integer:=10;
 term text:=btrim(coalesce(p_data->>'q','')); kind text:=p_data->>'category';
 place text:=p_data->>'place'; sort text:=coalesce(p_data->>'sort','newest');
 page integer:=coalesce((p_data->>'page')::integer,1);
BEGIN
 IF length(term)>100 OR page NOT BETWEEN 1 AND 10000 OR sort NOT IN ('newest','oldest','az')
   OR kind IS NOT NULL AND kind NOT IN ('kitap','film','dizi','muzik') OR place IS NOT NULL AND place NOT IN ('own','friends')
   OR p_kind IS NULL OR p_kind NOT IN ('comments','liked') THEN
   RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz listeleme parametresi.';
 END IF;
 term:=collection.search_fold(term);
 IF p_kind='comments' THEN
   WITH found AS (
     SELECT c.id,c.item_id,c.body,c.anonymous,c.spoiler,c.created_at,i.title,i.category,i.user_id,i.user_id=actor AS own,p.display_name
     FROM collection.comments c JOIN collection.items i ON i.id=c.item_id JOIN collection.profiles p ON p.id=i.user_id
     WHERE c.author_id=actor AND c.deleted_at IS NULL AND (kind IS NULL OR i.category=kind)
       AND (place IS NULL OR (i.user_id=actor)=(place='own'))
       AND (term='' OR strpos(collection.search_fold(c.body),term)>0 OR strpos(collection.search_fold(i.title),term)>0)
   ), shown AS (
     SELECT f.*,row_number() OVER(ORDER BY CASE WHEN sort='az' THEN collection.search_fold(f.title) END,
       CASE WHEN sort='oldest' THEN f.id END,f.id DESC) AS position FROM found f
   )
   SELECT (SELECT count(*) FROM found),coalesce(jsonb_agg(jsonb_build_object('id',s.id::text,'item_id',s.item_id::text,'body',s.body,
     'anonymous',s.anonymous,'spoiler',s.spoiler,'created_at',s.created_at,'title',s.title,'category',s.category,'owner_id',s.user_id,'own',s.own,
     'owner_name',CASE WHEN NOT s.own THEN s.display_name END) ORDER BY s.position),'[]'::jsonb)
   INTO total,result FROM shown s WHERE s.position>(page-1)*page_size AND s.position<=page*page_size;
 ELSE
   -- Yalnızca şu an görebildiği içerikler: herkese açık hesaplar ve arkadaşlar.
   WITH found AS (
     SELECT i.id,i.title,i.creator,i.category,i.year,i.poster_path,i.source,i.music_release_id,i.youtube_id,i.user_id,p.display_name,r.reacted_at
     FROM collection.item_reactions r JOIN collection.items i ON i.id=r.item_id JOIN collection.profiles p ON p.id=i.user_id
     JOIN accounts.users u ON u.id=i.user_id
     WHERE r.voter_id=actor AND r.reaction=1 AND i.user_id<>actor AND u.disabled_at IS NULL AND u.email_verified_at IS NOT NULL
       AND (p.is_public OR EXISTS(SELECT 1 FROM collection.friendships f WHERE f.status='accepted' AND
         least(f.requester_id,f.recipient_id)=least(actor,i.user_id) AND greatest(f.requester_id,f.recipient_id)=greatest(actor,i.user_id)))
       AND (kind IS NULL OR i.category=kind)
       AND (term='' OR strpos(collection.search_fold(i.title),term)>0 OR strpos(collection.search_fold(i.creator),term)>0
         OR strpos(collection.search_fold(p.display_name),term)>0)
   ), shown AS (
     SELECT f.*,row_number() OVER(ORDER BY CASE WHEN sort='az' THEN collection.search_fold(f.title) END,
       CASE WHEN sort='oldest' THEN coalesce(f.reacted_at,'-infinity'::timestamptz) END,
       CASE WHEN sort='newest' THEN f.reacted_at END DESC NULLS LAST,
       CASE WHEN sort='oldest' THEN f.id END,f.id DESC) AS position FROM found f
   )
   SELECT (SELECT count(*) FROM found),coalesce(jsonb_agg(jsonb_build_object('id',s.id::text,'title',s.title,'creator',s.creator,
     'category',s.category,'year',s.year,'poster_path',s.poster_path,'source',s.source,'music_release_id',s.music_release_id,'youtube_id',s.youtube_id,
     'owner_id',s.user_id,'owner_name',s.display_name,'liked_at',s.reacted_at) ORDER BY s.position),'[]'::jsonb)
   INTO total,result FROM shown s WHERE s.position>(page-1)*page_size AND s.position<=page*page_size;
 END IF;
 RETURN jsonb_build_object('entries',result,'total',total,'page',page,'pages',greatest(1,ceil(total::numeric/page_size)::integer));
END;
$$;
