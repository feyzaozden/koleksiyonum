-- Aktivite kayıtlarında yeni hesap açılışı. Kayıt formundan açılan her hesap yazılır;
-- son 90 günde açılmış hesaplar gerçek açılış tarihiyle eklenir. Bu eski kayıtlar listenin başına
-- çıkmasın diye liste artık kayıt numarasına değil tarihe göre sıralanır.
ALTER TABLE collection.access_activity DROP CONSTRAINT access_activity_action_check;
ALTER TABLE collection.access_activity ADD CONSTRAINT access_activity_action_check CHECK(action IN ('account_created','auth_login','site_opened','page_reloaded','item_added','item_updated','item_deleted','comment_added','reply_added','comment_deleted','item_reaction','comment_reaction','friend_requested','friend_accepted','friend_removed','account_controls_changed','account_deleted'));
INSERT INTO collection.access_activity(actor_id,action,origin,occurred_at)
SELECT u.id,'account_created','server',u.created_at FROM accounts.users u JOIN collection.profiles p ON p.id=u.id
WHERE u.created_at>=now()-interval '90 days' ORDER BY u.created_at;
DO $$
DECLARE old text; new text; step text[];
BEGIN
 old:=pg_get_functiondef('accounts.register_user(text,text,text,text)'::regprocedure);
 new:=replace(old,'RETURN result;',$q$INSERT INTO collection.access_activity(actor_id,action,origin) VALUES(result,'account_created','server');
  RETURN result;$q$);
 IF new=old THEN RAISE EXCEPTION 'Kayıt fonksiyonu beklenen biçimde değil.'; END IF;
 EXECUTE new;
 new:=pg_get_functiondef('collection.access_history(text,text,text,bigint)'::regprocedure);
 FOREACH step SLICE 1 IN ARRAY ARRAY[
  [$q$'','auth_login'$q$,$q$'','account_created','auth_login'$q$],
  ['ORDER BY q.id DESC','ORDER BY q.occurred_at DESC,q.id DESC'],
  ['SELECT a.id,jsonb_build_object','SELECT a.id,a.occurred_at,jsonb_build_object'],
  ['a.id<p_before','(a.occurred_at,a.id)<(SELECT c.occurred_at,c.id FROM collection.access_activity c WHERE c.id=p_before)'],
  ['ORDER BY a.id DESC','ORDER BY a.occurred_at DESC,a.id DESC']] LOOP
  old:=new; new:=replace(old,step[1],step[2]);
  IF new=old THEN RAISE EXCEPTION 'Aktivite listesi beklenen biçimde değil: %',step[1]; END IF;
 END LOOP;
 EXECUTE new;
END; $$;
