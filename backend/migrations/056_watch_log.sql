-- İzlenen dizi bölümleri gün gün tutulur: kalınan bölüm ilerleyince aradaki fark o güne yazılır, geri alınınca düşülür.
-- Günler İstanbul saatine göredir. Kayıt yalnızca sahibine gösterilir; içerik ya da hesap silinince o da silinir.
-- 50 bölümü aşan sıçrama izleme değil düzeltme sayılır, yazılmaz.
CREATE TABLE collection.watch_log (
 item_id bigint NOT NULL REFERENCES collection.items(id) ON DELETE CASCADE,
 day date NOT NULL,
 episodes integer NOT NULL CHECK(episodes BETWEEN 1 AND 1000),
 PRIMARY KEY(item_id,day)
);
REVOKE ALL ON collection.watch_log FROM PUBLIC,collection_app;

-- İki kalınan yer arasındaki bölüm sayısı. Bölüm sayısı bilinmeyen sezon bitirilirken yalnızca kalınan bölüm sayılır.
CREATE FUNCTION collection.episodes_between(p_old jsonb,p_new jsonb) RETURNS integer
LANGUAGE plpgsql IMMUTABLE SET search_path='' AS $$
DECLARE so integer:=(p_old->>'season')::integer; po integer:=(p_old->>'position')::integer;
 sn integer:=(p_new->>'season')::integer; pn integer:=(p_new->>'position')::integer;
 counts jsonb:=coalesce(p_old->'episodes','{}')||coalesce(p_new->'episodes','{}'); total integer;
BEGIN
 IF so IS NULL OR po IS NULL OR sn IS NULL OR pn IS NULL THEN RETURN 0; END IF;
 IF sn=so THEN RETURN pn-po; END IF;
 IF sn<so THEN RETURN -collection.episodes_between(p_new,p_old); END IF;
 IF sn-so>50 THEN RETURN 1000; END IF;
 total:=greatest(coalesce((counts->>so::text)::integer-po+1,1),1)+pn-1;
 FOR s IN so+1..sn-1 LOOP total:=total+coalesce((counts->>s::text)::integer,0); END LOOP;
 RETURN total;
END; $$;

CREATE FUNCTION collection.log_episodes() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE today date:=(now() AT TIME ZONE 'Europe/Istanbul')::date; target date:=today; n integer:=0;
 pos integer:=(NEW.progress->>'position')::integer; season integer:=(NEW.progress->>'season')::integer;
BEGIN
 IF NEW.progress IS DISTINCT FROM OLD.progress THEN
  IF OLD.progress->>'position' IS NOT NULL THEN n:=collection.episodes_between(OLD.progress,NEW.progress);
  -- İlk kez girilen yer, dizi bugün başladıysa bugün izlenmiştir; yarısında eklenen dizinin eski bölümleri sayılmaz.
  ELSIF season=1 AND (NEW.start_date=today OR (NEW.start_date IS NULL AND (NEW.started_at AT TIME ZONE 'Europe/Istanbul')::date=today
    AND (NEW.added_at AT TIME ZONE 'Europe/Istanbul')::date<today)) THEN n:=pos-1;
  END IF;
 END IF;
 IF NEW.status='bitti' AND OLD.status='devam' AND pos IS NOT NULL THEN
  target:=coalesce(NEW.end_date,today);
  n:=n+CASE WHEN season>=coalesce((NEW.progress->>'seasons')::integer,season) THEN greatest(coalesce((NEW.progress->'episodes'->>season::text)::integer-pos+1,1),1) ELSE 1 END;
 END IF;
 IF n=0 OR abs(n)>50 THEN RETURN NULL; END IF;
 IF n>0 THEN
  INSERT INTO collection.watch_log AS w(item_id,day,episodes) VALUES(NEW.id,target,n)
  ON CONFLICT(item_id,day) DO UPDATE SET episodes=least(w.episodes+excluded.episodes,1000);
 ELSE
  DELETE FROM collection.watch_log WHERE item_id=NEW.id AND day=target AND episodes+n<=0;
  UPDATE collection.watch_log SET episodes=episodes+n WHERE item_id=NEW.id AND day=target;
 END IF;
 RETURN NULL;
END; $$;
CREATE TRIGGER items_log_episodes AFTER UPDATE ON collection.items
 FOR EACH ROW WHEN (NEW.category='dizi') EXECUTE FUNCTION collection.log_episodes();

CREATE FUNCTION collection.list_watch_log(p_session text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=collection.require_actor(p_session);
BEGIN
 RETURN jsonb_build_object('days',(SELECT coalesce(jsonb_agg(jsonb_build_object('item_id',w.item_id::text,'day',w.day,'episodes',w.episodes) ORDER BY w.day DESC,w.item_id),'[]')
  FROM collection.watch_log w JOIN collection.items i ON i.id=w.item_id WHERE i.user_id=actor));
END; $$;
REVOKE ALL ON FUNCTION collection.episodes_between(jsonb,jsonb),collection.log_episodes(),collection.list_watch_log(text) FROM PUBLIC,collection_app;
GRANT EXECUTE ON FUNCTION collection.list_watch_log(text) TO collection_app;
