-- "Başlama anı" (started_at) yalnızca içerik gerçekten başlandığında yazılır: eklenirken "devam" ise ya da
-- durumu "bekliyor" veya "bitti"den "devam"a geçtiğinde. Eskiden her düzenleme (yalnızca puan değişse bile)
-- durumu yeniden yazdığı için tetikleyici çalışıyor, başlama anı boş olan eski "devam" içeriklerine o günü
-- yazıyordu; içerik yılın özetinde ve aylık mektupta yanlış ayda "başladın" görünüyordu.
CREATE OR REPLACE FUNCTION collection.track_started() RETURNS trigger
LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NEW.status='bekliyor' THEN NEW.started_at:=NULL;
 ELSIF NEW.status='devam' AND NEW.started_at IS NULL AND (TG_OP='INSERT' OR OLD.status IS DISTINCT FROM 'devam') THEN
   NEW.started_at:=now();
 END IF;
 RETURN NEW;
END; $$;

-- Yanlış yazılmış başlama anlarını temizler: başlama anı izlenmeye başlamadan (027) önce eklenmiş,
-- başlangıç tarihi girilmemiş içeriklere sonradan yazılmış olanlar. Bunların çoğu bir düzenlemenin izidir;
-- temizlenen içerik ay kutularında "başladın" olarak görünmez, bitirildiyse bitirdiği ayda yine görünür.
DO $$
DECLARE tracked timestamptz;
BEGIN
 IF to_regclass('backend_meta.migrations') IS NULL THEN RETURN; END IF;
 SELECT applied_at INTO tracked FROM backend_meta.migrations WHERE name='027_letter_started_preview_mail.sql';
 IF tracked IS NULL THEN RETURN; END IF;
 UPDATE collection.items SET started_at=NULL
  WHERE started_at IS NOT NULL AND start_date IS NULL AND added_at<tracked AND started_at>=tracked;
END $$;
