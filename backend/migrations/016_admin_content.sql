CREATE TABLE collection.admins (
 user_id uuid PRIMARY KEY REFERENCES accounts.users(id) ON DELETE CASCADE,
 granted_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE collection.announcements (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 title text NOT NULL CHECK(length(btrim(title)) BETWEEN 1 AND 200),
 body text NOT NULL CHECK(length(btrim(body)) BETWEEN 1 AND 10000),
 icon text NOT NULL DEFAULT '🔔' CHECK(length(icon)<=16),
 revision integer NOT NULL DEFAULT 1,
 published_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE collection.announcement_reads (
 user_id uuid NOT NULL REFERENCES accounts.users(id) ON DELETE CASCADE,
 announcement_id bigint NOT NULL REFERENCES collection.announcements(id) ON DELETE CASCADE,
 read_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,announcement_id)
);
CREATE TABLE collection.site_privacy (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 title text NOT NULL CHECK(length(btrim(title)) BETWEEN 1 AND 200),
 body text NOT NULL CHECK(length(body)<=50000),
 revision integer NOT NULL DEFAULT 0,
 updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO collection.site_privacy(title,body) VALUES('Gizlilik politikası','');
CREATE TABLE collection.privacy_versions (
 revision integer PRIMARY KEY,title text NOT NULL,body text NOT NULL,
 editor_id uuid REFERENCES accounts.users(id) ON DELETE SET NULL,
 published_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE collection.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE collection.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE collection.announcement_reads ENABLE ROW LEVEL SECURITY;
ALTER TABLE collection.site_privacy ENABLE ROW LEVEL SECURITY;
ALTER TABLE collection.privacy_versions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON collection.admins,collection.announcements,collection.announcement_reads,collection.site_privacy,collection.privacy_versions FROM PUBLIC,collection_app;

CREATE FUNCTION collection.content(p_session text,op text,d jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid; is_admin boolean; entry collection.announcements; policy collection.site_privacy; result jsonb;
BEGIN
 IF op='privacy' THEN
  SELECT * INTO policy FROM collection.site_privacy WHERE singleton;
  RETURN jsonb_build_object('policy',jsonb_build_object('title',policy.title,'body',policy.body,'revision',policy.revision,'updated_at',policy.updated_at));
 END IF;
 actor:=collection.require_actor(p_session);
 SELECT EXISTS(SELECT 1 FROM collection.admins WHERE user_id=actor) INTO is_admin;
 IF op='permission' THEN RETURN jsonb_build_object('admin',is_admin); END IF;
 IF op='count' THEN RETURN jsonb_build_object('unread',(SELECT count(*) FROM collection.announcements a WHERE NOT EXISTS(SELECT 1 FROM collection.announcement_reads r WHERE r.user_id=actor AND r.announcement_id=a.id))); END IF;
 IF op='list' THEN
  SELECT coalesce(jsonb_agg(q.entry ORDER BY q.id DESC),'[]'::jsonb) INTO result FROM (
   SELECT a.id,(to_jsonb(a)||jsonb_build_object('id',a.id::text,'read_at',r.read_at)) AS entry
   FROM collection.announcements a LEFT JOIN collection.announcement_reads r ON r.announcement_id=a.id AND r.user_id=actor
   WHERE (d->>'before_id') IS NULL OR a.id<(d->>'before_id')::bigint ORDER BY a.id DESC LIMIT 30
  ) q; RETURN jsonb_build_object('entries',result);
 END IF;
 IF op='read' THEN
  PERFORM 1 FROM collection.announcements WHERE id=(d->>'id')::bigint FOR KEY SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='Duyuru bulunamadı.'; END IF;
  INSERT INTO collection.announcement_reads(user_id,announcement_id) VALUES(actor,(d->>'id')::bigint) ON CONFLICT DO NOTHING;
  RETURN '{"ok":true}';
 END IF;
 -- No username, request metadata or client flag can grant this permission.
 PERFORM 1 FROM collection.admins WHERE user_id=actor FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0403',MESSAGE='Bu işlem için yetkin yok.'; END IF;
 IF op='privacy-save' THEN
  SELECT * INTO policy FROM collection.site_privacy WHERE singleton FOR UPDATE;
  IF policy.revision IS DISTINCT FROM (d->>'revision')::integer THEN RAISE EXCEPTION USING ERRCODE='P0409',MESSAGE='Metin değişmiş. Taslağını saklayıp güncel metni yükle.'; END IF;
  IF length(btrim(coalesce(d->>'body','')))=0 THEN RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Metin boş olamaz.'; END IF;
  UPDATE collection.site_privacy SET title=btrim(d->>'title'),body=btrim(d->>'body'),revision=revision+1,updated_at=now() WHERE singleton RETURNING * INTO policy;
  INSERT INTO collection.privacy_versions(revision,title,body,editor_id) VALUES(policy.revision,policy.title,policy.body,actor);
  RETURN collection.content(NULL,'privacy','{}');
 ELSIF op='create' THEN
  INSERT INTO collection.announcements(title,body,icon) VALUES(btrim(d->>'title'),btrim(d->>'body'),coalesce(d->>'icon','🔔')) RETURNING * INTO entry;
 ELSIF op IN ('edit','delete') THEN
  SELECT * INTO entry FROM collection.announcements WHERE id=(d->>'id')::bigint FOR UPDATE;
  IF entry.id IS NULL THEN RAISE EXCEPTION USING ERRCODE='P0404',MESSAGE='Duyuru bulunamadı.'; END IF;
  IF entry.revision IS DISTINCT FROM (d->>'revision')::integer THEN RAISE EXCEPTION USING ERRCODE='P0409',MESSAGE='Duyuru değişmiş. Güncel duyuruyu yükle.'; END IF;
  IF op='delete' THEN DELETE FROM collection.announcements WHERE id=entry.id; RETURN '{"ok":true}'; END IF;
  UPDATE collection.announcements SET title=btrim(d->>'title'),body=btrim(d->>'body'),icon=coalesce(d->>'icon','🔔'),revision=revision+1,updated_at=now() WHERE id=entry.id RETURNING * INTO entry;
 ELSE RAISE EXCEPTION USING ERRCODE='P0400',MESSAGE='Geçersiz işlem.';
 END IF;
 RETURN jsonb_build_object('entry',to_jsonb(entry)||jsonb_build_object('id',entry.id::text));
END; $$;
REVOKE ALL ON FUNCTION collection.content(text,text,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION collection.content(text,text,jsonb) TO collection_app;
