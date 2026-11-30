CREATE TABLE collection.access_activity (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 actor_id uuid NOT NULL REFERENCES accounts.users(id) ON DELETE CASCADE,
 action text NOT NULL CHECK(action IN ('auth_login','site_opened','page_reloaded')),
 origin text NOT NULL CHECK(origin IN ('server','client_reported')),
 occurred_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 document_id uuid,
 navigation_kind text CHECK(navigation_kind IN ('navigate','reload','back_forward')),
 CHECK((action='auth_login' AND origin='server' AND document_id IS NULL AND navigation_kind IS NULL)
  OR (action IN ('site_opened','page_reloaded') AND origin='client_reported' AND document_id IS NOT NULL AND navigation_kind IS NOT NULL)),
 UNIQUE(actor_id,document_id)
);
CREATE INDEX ON collection.access_activity(actor_id,id DESC);
CREATE INDEX ON collection.access_activity(occurred_at);
ALTER TABLE collection.access_activity ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON collection.access_activity FROM PUBLIC,collection_app;

-- Wrap the existing credential/session transaction. Password changes rotate sessions
-- through a different function and are not incorrectly recorded as a new login.
ALTER FUNCTION accounts.issue_session(uuid,text,text,text,boolean) RENAME TO issue_session_without_activity;
REVOKE ALL ON FUNCTION accounts.issue_session_without_activity(uuid,text,text,text,boolean) FROM PUBLIC,collection_app;
CREATE FUNCTION accounts.issue_session(p_user uuid,p_expected_hash text,p_token_hash text,p_old_hash text,p_local_unverified boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE issued boolean;
BEGIN
 issued:=accounts.issue_session_without_activity(p_user,p_expected_hash,p_token_hash,p_old_hash,p_local_unverified);
 IF issued THEN
  INSERT INTO collection.access_activity(actor_id,action,origin) VALUES(p_user,'auth_login','server');
  DELETE FROM collection.access_activity WHERE occurred_at<now()-interval '90 days';
 END IF;
 RETURN issued;
END; $$;
REVOKE ALL ON FUNCTION accounts.issue_session(uuid,text,text,text,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION accounts.issue_session(uuid,text,text,text,boolean) TO collection_app;

CREATE FUNCTION collection.access_visit(p_session text,p_document uuid,p_navigation text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session);
BEGIN
 IF p_document IS NULL OR p_navigation IS NULL OR p_navigation NOT IN ('navigate','reload','back_forward') THEN
  RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz ziyaret bilgisi.';
 END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(actor::text,20261130));
 IF EXISTS(SELECT 1 FROM collection.access_activity WHERE actor_id=actor AND document_id=p_document) THEN RETURN; END IF;
 IF NOT accounts.consume_auth_limit('access-visit:'||actor::text,100) THEN RAISE EXCEPTION USING ERRCODE='P0429',MESSAGE='Çok sık ziyaret bildirimi.'; END IF;
 INSERT INTO collection.access_activity(actor_id,action,origin,document_id,navigation_kind)
 VALUES(actor,CASE WHEN p_navigation='reload' THEN 'page_reloaded' ELSE 'site_opened' END,'client_reported',p_document,p_navigation);
 DELETE FROM collection.access_activity WHERE occurred_at<now()-interval '90 days';
END; $$;
REVOKE ALL ON FUNCTION collection.access_visit(text,uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION collection.access_visit(text,uuid,text) TO collection_app;

CREATE FUNCTION collection.access_history(p_session text,p_username text DEFAULT '',p_action text DEFAULT '',p_before bigint DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session); target uuid; result jsonb;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM collection.admins WHERE user_id=actor) THEN RAISE EXCEPTION USING ERRCODE='P0403',MESSAGE='Bu işlem için yetkin yok.'; END IF;
 IF p_action IS NULL OR p_action NOT IN ('','auth_login','site_opened','page_reloaded') OR p_before<=0 THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz filtre.'; END IF;
 IF coalesce(btrim(p_username),'')<>'' THEN
  SELECT id INTO target FROM collection.profiles WHERE username=lower(btrim(p_username));
  IF target IS NULL THEN RETURN '{"entries":[],"user_found":false}'; END IF;
 END IF;
 SELECT coalesce(jsonb_agg(q.entry ORDER BY q.id DESC),'[]'::jsonb) INTO result FROM (
  SELECT a.id,jsonb_build_object('id',a.id::text,'username',p.username,'action',a.action,'origin',a.origin,'occurred_at',a.occurred_at,'navigation_kind',a.navigation_kind) AS entry
  FROM collection.access_activity a JOIN collection.profiles p ON p.id=a.actor_id
  WHERE (target IS NULL OR a.actor_id=target) AND (p_action='' OR a.action=p_action)
   AND (p_before IS NULL OR a.id<p_before) AND a.occurred_at>=now()-interval '90 days'
  ORDER BY a.id DESC LIMIT 50
 ) q;
 RETURN jsonb_build_object('entries',result,'user_found',true);
END; $$;
REVOKE ALL ON FUNCTION collection.access_history(text,text,text,bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION collection.access_history(text,text,text,bigint) TO collection_app;
