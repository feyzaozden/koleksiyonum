-- "Bilgi" yalnızca arkadaşlara açık: kayıt tarihi arkadaş olmayana gönderilmez.
-- Kabul tarihi kayıtlı olmayan eski arkadaşlıklarda isteğin tarihi kullanılır; tarih hiç boş kalmaz.
DO $$
DECLARE old text; new text;
BEGIN
 old:=pg_get_functiondef('collection.social(text,text,jsonb)'::regprocedure);
 new:=replace(old,'(SELECT u.created_at FROM accounts.users u WHERE u.id=target)',$q$CASE WHEN rel.status='accepted' THEN (SELECT u.created_at FROM accounts.users u WHERE u.id=target) END$q$);
 IF new=old THEN RAISE EXCEPTION 'Kayıt tarihi sorgusu beklenen biçimde değil.'; END IF;
 old:=new;
 new:=replace(old,$q$CASE WHEN rel.status='accepted' THEN rel.accepted_at END$q$,$q$CASE WHEN rel.status='accepted' THEN coalesce(rel.accepted_at,rel.created_at) END$q$);
 IF new=old THEN RAISE EXCEPTION 'Arkadaşlık tarihi sorgusu beklenen biçimde değil.'; END IF;
 EXECUTE new;
END; $$;
