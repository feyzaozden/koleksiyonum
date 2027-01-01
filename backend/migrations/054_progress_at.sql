-- "Son ilerleme anı": devam eden içerikte ilerleme değiştiğinde, içerik "devam" olarak eklendiğinde ya da
-- durumu "devam"a geçtiğinde yazılır. Ana sayfa uzun süredir ara verilenleri bununla bulur.
-- Puan, not ya da tarih düzenlemek ilerleme sayılmaz.
ALTER TABLE collection.items ADD COLUMN progress_at timestamptz;

-- Eski kayıtlar: son 90 günün aktivite kayıtlarındaki en son düzenleme. Kaydı olmayanlar boş kalır;
-- onlarda başlama tarihi (o da yoksa eklenme tarihi) kullanılır. Tetikleyiciden önce çalışır.
UPDATE collection.items i SET progress_at=a.last_edit
FROM (SELECT details->>'item_id' AS item_id,actor_id,max(occurred_at) AS last_edit FROM collection.access_activity
  WHERE action IN ('item_added','item_updated') GROUP BY 1,2) a
WHERE i.status='devam' AND a.item_id=i.id::text AND a.actor_id=i.user_id;

CREATE FUNCTION collection.track_progress() RETURNS trigger
LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NEW.status<>'devam' THEN NEW.progress_at:=NULL;
 ELSIF TG_OP='INSERT' THEN NEW.progress_at:=coalesce(NEW.progress_at,now());
 ELSIF OLD.status IS DISTINCT FROM 'devam' OR NEW.progress IS DISTINCT FROM OLD.progress THEN NEW.progress_at:=now();
 END IF;
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION collection.track_progress() FROM PUBLIC,collection_app;
CREATE TRIGGER items_track_progress BEFORE INSERT OR UPDATE ON collection.items
 FOR EACH ROW EXECUTE FUNCTION collection.track_progress();
