-- Yılın özeti müziği. Lisansı dosyanın tek başına dağıtılmasına izin vermediği için açık depoya girmez:
-- yönetici Profilim'den bir kez yükler, dosya veritabanında (yedekle birlikte) durur. Yalnızca giriş yapmış kişiler dinler.
CREATE TABLE collection.year_summary_music (
  id boolean PRIMARY KEY DEFAULT true CHECK(id),
  audio bytea NOT NULL CHECK(octet_length(audio) BETWEEN 1 AND 8388608),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES accounts.users(id) ON DELETE SET NULL
);
ALTER TABLE collection.year_summary_music ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON collection.year_summary_music FROM PUBLIC,collection_app;

-- Giriş yapmış herkes: müzik (yoksa satır dönmez).
CREATE FUNCTION collection.year_summary_music_get(p_session text) RETURNS TABLE(audio bytea,updated_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  PERFORM collection.require_actor(p_session);
  RETURN QUERY SELECT m.audio,m.updated_at FROM collection.year_summary_music m;
END; $$;

-- Yalnızca yönetici: yükler ya da (NULL ile) kaldırır.
CREATE FUNCTION collection.year_summary_music_set(p_session text,p_audio bytea) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session);
BEGIN
  IF NOT EXISTS(SELECT 1 FROM collection.admins WHERE user_id=actor) THEN RAISE EXCEPTION USING ERRCODE='P0403',MESSAGE='Bu işlem için yetkin yok.'; END IF;
  IF p_audio IS NULL THEN DELETE FROM collection.year_summary_music;
  ELSE INSERT INTO collection.year_summary_music(id,audio,updated_at,updated_by) VALUES(true,p_audio,now(),actor)
    ON CONFLICT(id) DO UPDATE SET audio=EXCLUDED.audio,updated_at=EXCLUDED.updated_at,updated_by=EXCLUDED.updated_by;
  END IF;
  RETURN jsonb_build_object('music',p_audio IS NOT NULL);
END; $$;

REVOKE ALL ON FUNCTION collection.year_summary_music_get(text),collection.year_summary_music_set(text,bytea) FROM PUBLIC,collection_app;
GRANT EXECUTE ON FUNCTION collection.year_summary_music_get(text),collection.year_summary_music_set(text,bytea) TO collection_app;
