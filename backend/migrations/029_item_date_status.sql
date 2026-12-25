-- Başlangıç veya bitiş tarihi girilmiş içeriklerin durumu tarihlerle tutarlı tutulur:
-- bitiş tarihi varsa "bitti", yalnızca başlangıç tarihi varsa ve "bekliyor"da kalmışsa "devam" olur.

CREATE FUNCTION collection.sync_item_status_from_dates() RETURNS trigger
LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NEW.category <> 'muzik' THEN
   IF NEW.end_date IS NOT NULL THEN
     NEW.status := 'bitti';
   ELSIF NEW.start_date IS NOT NULL AND NEW.status = 'bekliyor' THEN
     NEW.status := 'devam';
   END IF;
 END IF;
 RETURN NEW;
END; $$;

-- Harf sırasıyla items_track_finished ve items_track_started tetikleyicilerinden önce çalışır.
CREATE TRIGGER guard_item_status_dates BEFORE INSERT OR UPDATE ON collection.items
 FOR EACH ROW EXECUTE FUNCTION collection.sync_item_status_from_dates();

-- Daha önce tarih girildiği halde "bekliyor" veya "devam" durumunda kalmış mevcut kayıtları düzeltir.
UPDATE collection.items
SET status = 'bitti'
WHERE category <> 'muzik' AND end_date IS NOT NULL AND status <> 'bitti';

UPDATE collection.items
SET status = 'devam'
WHERE category <> 'muzik' AND end_date IS NULL AND start_date IS NOT NULL AND status = 'bekliyor';

REVOKE ALL ON FUNCTION collection.sync_item_status_from_dates() FROM PUBLIC,collection_app;
