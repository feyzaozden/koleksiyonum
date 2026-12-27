-- Admins can delete an account completely; the same e-mail can then register again.
ALTER TABLE collection.access_activity DROP CONSTRAINT access_activity_action_check;
ALTER TABLE collection.access_activity ADD CONSTRAINT access_activity_action_check CHECK(action IN ('auth_login','site_opened','page_reloaded','item_added','item_updated','item_deleted','comment_added','reply_added','comment_deleted','item_reaction','comment_reaction','friend_requested','friend_accepted','friend_removed','account_controls_changed','account_deleted'));

CREATE OR REPLACE FUNCTION collection.account_controls(p_session text,p_operation text,p_data jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session); target uuid; u accounts.users; name text; old_flags jsonb; flags jsonb; editable boolean;
BEGIN
 PERFORM 1 FROM collection.admins WHERE user_id=actor FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0403',MESSAGE='Bu işlem için yetkin yok.'; END IF;
 IF p_data IS NULL OR jsonb_typeof(p_data)<>'object' THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz bilgi.'; END IF;
 IF p_operation='lookup' THEN
  IF jsonb_typeof(p_data->'username') IS DISTINCT FROM 'string' OR length(btrim(p_data->>'username')) NOT BETWEEN 3 AND 30
   OR EXISTS(SELECT 1 FROM jsonb_object_keys(p_data) k WHERE k<>'username') THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Kullanıcı adını yaz.'; END IF;
  SELECT id INTO target FROM collection.profiles WHERE username=lower(btrim(p_data->>'username'));
  IF target IS NULL THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='Kullanıcı bulunamadı.'; END IF;
 ELSIF p_operation='save' THEN
  IF EXISTS(SELECT 1 FROM jsonb_object_keys(p_data) k WHERE k NOT IN ('user_id','revision','block_items','block_comments','block_reactions','disabled'))
   OR jsonb_typeof(p_data->'user_id') IS DISTINCT FROM 'string'
   OR jsonb_typeof(p_data->'revision') IS DISTINCT FROM 'number'
   OR EXISTS(SELECT 1 FROM unnest(ARRAY['block_items','block_comments','block_reactions','disabled']) k WHERE jsonb_typeof(p_data->k) IS DISTINCT FROM 'boolean') THEN
   RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz hesap ayarı.';
  END IF;
  target:=(p_data->>'user_id')::uuid;
 ELSIF p_operation='delete' THEN
  IF EXISTS(SELECT 1 FROM jsonb_object_keys(p_data) k WHERE k NOT IN ('user_id','username'))
   OR jsonb_typeof(p_data->'user_id') IS DISTINCT FROM 'string' OR jsonb_typeof(p_data->'username') IS DISTINCT FROM 'string' THEN
   RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz hesap silme isteği.';
  END IF;
  target:=(p_data->>'user_id')::uuid;
 ELSE RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz işlem.'; END IF;
 editable:=target<>actor AND NOT EXISTS(SELECT 1 FROM collection.admins WHERE user_id=target);
 IF p_operation='delete' THEN
  IF NOT editable THEN RAISE EXCEPTION USING ERRCODE='P0403',MESSAGE='Yönetici hesapları bu ekrandan silinemez.'; END IF;
  SELECT * INTO u FROM accounts.users WHERE id=target FOR UPDATE;
  IF u.id IS NULL THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='Kullanıcı bulunamadı.'; END IF;
  SELECT username INTO name FROM collection.profiles WHERE id=target;
  -- The typed username guards against deleting a different account than the one on screen.
  IF name IS DISTINCT FROM lower(btrim(p_data->>'username')) THEN RAISE EXCEPTION USING ERRCODE='P0409',MESSAGE='Kullanıcı adı eşleşmiyor.'; END IF;
  -- Everything the account owns is removed through ON DELETE CASCADE; its comments lose their author and stay hidden.
  -- The e-mail address is freed, so the person can sign up again with it as a brand new account.
  PERFORM set_config('collection.audit_actor','',true);
  DELETE FROM accounts.users WHERE id=target;
  INSERT INTO collection.access_activity(actor_id,action,origin,details)
   VALUES(actor,'account_deleted','server',jsonb_build_object('related_username',name));
  DELETE FROM collection.access_activity WHERE occurred_at<now()-interval '90 days';
  RETURN jsonb_build_object('deleted',true,'username',name);
 END IF;
 IF p_operation='save' THEN
  IF NOT editable THEN RAISE EXCEPTION USING ERRCODE='P0403',MESSAGE='Yönetici hesapları bu ekrandan kısıtlanamaz.'; END IF;
  SELECT * INTO u FROM accounts.users WHERE id=target FOR UPDATE;
 ELSE SELECT * INTO u FROM accounts.users WHERE id=target; END IF;
 IF u.id IS NULL THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='Kullanıcı bulunamadı.'; END IF;
 SELECT username INTO name FROM collection.profiles WHERE id=target;
 old_flags:=jsonb_build_object('block_items',u.block_items,'block_comments',u.block_comments,'block_reactions',u.block_reactions,'disabled',u.disabled_at IS NOT NULL);
 IF p_operation='save' THEN
  IF (p_data->>'revision')::integer IS DISTINCT FROM u.controls_revision THEN RAISE EXCEPTION USING ERRCODE='P0409',MESSAGE='Hesap ayarları değişmiş. Kullanıcıyı yeniden ara.'; END IF;
  flags:=p_data-ARRAY['user_id','revision'];
  IF flags IS DISTINCT FROM old_flags THEN
   UPDATE accounts.users SET block_items=(flags->>'block_items')::boolean,block_comments=(flags->>'block_comments')::boolean,
    block_reactions=(flags->>'block_reactions')::boolean,
    disabled_at=CASE WHEN (flags->>'disabled')::boolean THEN coalesce(disabled_at,now()) ELSE NULL END,
    controls_revision=controls_revision+1 WHERE id=target RETURNING * INTO u;
   IF u.disabled_at IS NOT NULL THEN
    DELETE FROM accounts.sessions WHERE user_id=target;
    DELETE FROM accounts.action_tokens WHERE user_id=target;
   END IF;
   INSERT INTO collection.access_activity(actor_id,action,origin,details)
    VALUES(actor,'account_controls_changed','server',jsonb_build_object('related_username',name,'target_id',target,'previous',old_flags,'current',flags));
   DELETE FROM collection.access_activity WHERE occurred_at<now()-interval '90 days';
  END IF;
 END IF;
 RETURN jsonb_build_object('user_id',target,'username',name,'revision',u.controls_revision,'editable',editable,
  'block_items',u.block_items,'block_comments',u.block_comments,'block_reactions',u.block_reactions,'disabled',u.disabled_at IS NOT NULL);
END; $$;

CREATE OR REPLACE FUNCTION collection.access_history(p_session text,p_username text DEFAULT '',p_action text DEFAULT '',p_before bigint DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session); target uuid; result jsonb;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM collection.admins WHERE user_id=actor) THEN RAISE EXCEPTION USING ERRCODE='P0403',MESSAGE='Bu işlem için yetkin yok.'; END IF;
 IF p_action IS NULL OR p_action NOT IN ('','auth_login','site_opened','page_reloaded','item_added','item_updated','item_deleted','comment_added','reply_added','comment_deleted','item_reaction','comment_reaction','friend_requested','friend_accepted','friend_removed','account_controls_changed','account_deleted') OR p_before<=0 THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz filtre.'; END IF;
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
