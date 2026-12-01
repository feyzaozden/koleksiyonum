-- Password verification happens in the backend. Upgrade and session issuance must
-- commit together, under the existing expected-hash/user lock (also used by reset).
CREATE FUNCTION accounts.issue_session_with_upgrade(p_user uuid,p_expected_hash text,p_token_hash text,p_old_hash text,p_local_unverified boolean,p_new_hash text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF p_expected_hash IS NULL OR p_expected_hash !~ '^\$2[aby]\$(0[4-9]|1[0-4])\$[./A-Za-z0-9]{53}$'
  OR p_new_hash IS NULL OR p_new_hash !~ '^scrypt\$131072\$8\$1\$[0-9a-f]{32}\$[0-9a-f]{128}$' THEN
  RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz parola geçişi.';
 END IF;
 IF NOT accounts.issue_session(p_user,p_expected_hash,p_token_hash,p_old_hash,p_local_unverified) THEN RETURN false; END IF;
 UPDATE accounts.users SET password_hash=p_new_hash WHERE id=p_user AND password_hash=p_expected_hash;
 IF NOT FOUND THEN RAISE EXCEPTION 'Credential changed during upgrade'; END IF;
 RETURN true;
END; $$;
REVOKE ALL ON FUNCTION accounts.issue_session_with_upgrade(uuid,text,text,text,boolean,text) FROM PUBLIC,collection_app;
GRANT EXECUTE ON FUNCTION accounts.issue_session_with_upgrade(uuid,text,text,text,boolean,text) TO collection_app;
