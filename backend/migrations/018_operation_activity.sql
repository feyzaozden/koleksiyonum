-- Only authenticated application mutations are audited. Maintenance/imports are not user actions.
ALTER TABLE collection.access_activity DROP CONSTRAINT access_activity_action_check;
ALTER TABLE collection.access_activity DROP CONSTRAINT access_activity_check;
ALTER TABLE collection.access_activity ADD COLUMN details jsonb NOT NULL DEFAULT '{}';
ALTER TABLE collection.access_activity ADD CHECK(action IN ('auth_login','site_opened','page_reloaded','item_added','item_updated','item_deleted','comment_added','reply_added','comment_deleted','item_reaction','comment_reaction','friend_requested','friend_accepted','friend_removed'));
ALTER TABLE collection.access_activity ADD CHECK(
 (origin='server' AND document_id IS NULL AND navigation_kind IS NULL AND action NOT IN ('site_opened','page_reloaded')) OR
 (origin='client_reported' AND document_id IS NOT NULL AND navigation_kind IS NOT NULL AND action IN ('site_opened','page_reloaded')));

CREATE OR REPLACE FUNCTION collection.require_actor(p_session text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid;
BEGIN
 SELECT u.id INTO actor FROM accounts.sessions s JOIN accounts.users u ON u.id=s.user_id
 WHERE s.token_hash=p_session AND s.expires_at>now() AND u.disabled_at IS NULL AND u.email_verified_at IS NOT NULL;
 IF actor IS NULL THEN RAISE EXCEPTION USING ERRCODE='P0401',MESSAGE='Giriş yapıp e-posta adresini doğrula.'; END IF;
 -- Transaction-local, overwritten by every authenticated entry point; never accepted from HTTP data.
 PERFORM set_config('collection.audit_actor',actor::text,true);
 RETURN actor;
END; $$;

CREATE FUNCTION collection.audit_operation() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=nullif(current_setting('collection.audit_actor',true),'')::uuid;
 old_data jsonb:=CASE WHEN TG_OP<>'INSERT' THEN to_jsonb(OLD) END;
 new_data jsonb:=CASE WHEN TG_OP<>'DELETE' THEN to_jsonb(NEW) END;
 row_data jsonb:=coalesce(new_data,old_data); event text; info jsonb; item bigint; other uuid;
BEGIN
 IF actor IS NULL OR pg_trigger_depth()>1 THEN RETURN NULL; END IF;
 IF TG_OP='UPDATE' AND (new_data-'revision') IS NOT DISTINCT FROM (old_data-'revision') THEN RETURN NULL; END IF;
 IF TG_TABLE_NAME='items' THEN
  event:=CASE TG_OP WHEN 'INSERT' THEN 'item_added' WHEN 'UPDATE' THEN 'item_updated' ELSE 'item_deleted' END;
  info:=jsonb_build_object('item_id',row_data->>'id','title',left(row_data->>'title',200),'category',row_data->>'category');
 ELSIF TG_TABLE_NAME='comments' THEN
  IF TG_OP='INSERT' THEN event:=CASE WHEN NEW.parent_id IS NULL THEN 'comment_added' ELSE 'reply_added' END;
  ELSIF TG_OP='UPDATE' AND OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL THEN event:='comment_deleted';
  ELSE RETURN NULL; END IF;
  info:=jsonb_build_object('item_id',row_data->>'item_id','comment_id',row_data->>'id','parent_id',row_data->>'parent_id');
 ELSIF TG_TABLE_NAME IN ('item_reactions','comment_reactions') THEN
  IF TG_TABLE_NAME='comment_reactions' THEN
   SELECT item_id INTO item FROM collection.comments WHERE id=(row_data->>'comment_id')::bigint AND deleted_at IS NULL;
   IF NOT FOUND THEN RETURN NULL; END IF; -- Soft-delete cleanup is not a vote withdrawal.
  ELSE item:=(row_data->>'item_id')::bigint; END IF;
  event:=CASE TG_TABLE_NAME WHEN 'item_reactions' THEN 'item_reaction' ELSE 'comment_reaction' END;
  info:=jsonb_build_object('item_id',item::text,'comment_id',row_data->>'comment_id','previous_reaction',old_data->'reaction','reaction',new_data->'reaction');
 ELSE
  event:=CASE WHEN TG_OP='DELETE' THEN 'friend_removed' WHEN row_data->>'status'='accepted' THEN 'friend_accepted' ELSE 'friend_requested' END;
  other:=CASE WHEN (row_data->>'requester_id')::uuid=actor THEN (row_data->>'recipient_id')::uuid ELSE (row_data->>'requester_id')::uuid END;
  info:=jsonb_build_object('friendship_id',row_data->>'id','related_username',(SELECT username FROM collection.profiles WHERE id=other),'previous_status',old_data->>'status','status',new_data->>'status');
 END IF;
 INSERT INTO collection.access_activity(actor_id,action,origin,details) VALUES(actor,event,'server',info);
 DELETE FROM collection.access_activity WHERE occurred_at<now()-interval '90 days';
 RETURN NULL;
END; $$;
REVOKE ALL ON FUNCTION collection.audit_operation() FROM PUBLIC,collection_app;
CREATE TRIGGER audit_items AFTER INSERT OR UPDATE OR DELETE ON collection.items FOR EACH ROW EXECUTE FUNCTION collection.audit_operation();
CREATE TRIGGER audit_comments AFTER INSERT OR UPDATE ON collection.comments FOR EACH ROW EXECUTE FUNCTION collection.audit_operation();
CREATE TRIGGER audit_item_reactions AFTER INSERT OR UPDATE OR DELETE ON collection.item_reactions FOR EACH ROW EXECUTE FUNCTION collection.audit_operation();
CREATE TRIGGER audit_comment_reactions AFTER INSERT OR UPDATE OR DELETE ON collection.comment_reactions FOR EACH ROW EXECUTE FUNCTION collection.audit_operation();
CREATE TRIGGER audit_friendships AFTER INSERT OR UPDATE OR DELETE ON collection.friendships FOR EACH ROW EXECUTE FUNCTION collection.audit_operation();

CREATE OR REPLACE FUNCTION collection.access_history(p_session text,p_username text DEFAULT '',p_action text DEFAULT '',p_before bigint DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session); target uuid; result jsonb;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM collection.admins WHERE user_id=actor) THEN RAISE EXCEPTION USING ERRCODE='P0403',MESSAGE='Bu işlem için yetkin yok.'; END IF;
 IF p_action IS NULL OR p_action NOT IN ('','auth_login','site_opened','page_reloaded','item_added','item_updated','item_deleted','comment_added','reply_added','comment_deleted','item_reaction','comment_reaction','friend_requested','friend_accepted','friend_removed') OR p_before<=0 THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz filtre.'; END IF;
 IF coalesce(btrim(p_username),'')<>'' THEN
  SELECT id INTO target FROM collection.profiles WHERE username=lower(btrim(p_username));
  IF target IS NULL THEN RETURN '{"entries":[],"user_found":false}'; END IF;
 END IF;
 SELECT coalesce(jsonb_agg(q.entry ORDER BY q.id DESC),'[]'::jsonb) INTO result FROM (
  SELECT a.id,jsonb_build_object('id',a.id::text,'username',p.username,'action',a.action,'origin',a.origin,'occurred_at',a.occurred_at,'navigation_kind',a.navigation_kind,'details',a.details) AS entry
  FROM collection.access_activity a JOIN collection.profiles p ON p.id=a.actor_id
  WHERE (target IS NULL OR a.actor_id=target) AND (p_action='' OR a.action=p_action)
   AND (p_before IS NULL OR a.id<p_before) AND a.occurred_at>=now()-interval '90 days'
  ORDER BY a.id DESC LIMIT 50
 ) q;
 RETURN jsonb_build_object('entries',result,'user_found',true);
END; $$;
