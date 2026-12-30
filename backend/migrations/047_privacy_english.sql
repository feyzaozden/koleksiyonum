-- Gizlilik politikasının İngilizcesi. content işlevi 016'daki tanımın aynısıdır; yalnızca title_en ve body_en eklendi.
ALTER TABLE collection.site_privacy ADD COLUMN title_en text NOT NULL DEFAULT '' CHECK(length(title_en)<=200),ADD COLUMN body_en text NOT NULL DEFAULT '' CHECK(length(body_en)<=50000);
ALTER TABLE collection.privacy_versions ADD COLUMN title_en text NOT NULL DEFAULT '',ADD COLUMN body_en text NOT NULL DEFAULT '';

CREATE OR REPLACE FUNCTION collection.content(p_session text,op text,d jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid; is_admin boolean; entry collection.announcements; policy collection.site_privacy; result jsonb;
BEGIN
 IF op='privacy' THEN
  SELECT * INTO policy FROM collection.site_privacy WHERE singleton;
  RETURN jsonb_build_object('policy',jsonb_build_object('title',policy.title,'body',policy.body,'title_en',policy.title_en,'body_en',policy.body_en,'revision',policy.revision,'updated_at',policy.updated_at));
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
  UPDATE collection.site_privacy SET title=btrim(d->>'title'),body=btrim(d->>'body'),title_en=btrim(coalesce(d->>'title_en',title_en)),body_en=btrim(coalesce(d->>'body_en',body_en)),revision=revision+1,updated_at=now() WHERE singleton RETURNING * INTO policy;
  INSERT INTO collection.privacy_versions(revision,title,body,title_en,body_en,editor_id) VALUES(policy.revision,policy.title,policy.body,policy.title_en,policy.body_en,actor);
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

-- Yöneticinin istediği metin güncellemesi (hesap silme, doğrulanmamış hesaplar, Claude ile analiz) ve İngilizcesi.
-- Yalnızca sayfadaki metin 24.12.2026 sürümüyle birebir aynıysa uygulanır; başka bir metnin üstüne yazılmaz.
WITH updated AS (
 UPDATE collection.site_privacy SET body=$metin$Son güncelleme: 30/12/2026

Koleksiyonum'u kullandığında bazı kişisel verilerin işlenir. Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) m.10 ve Aydınlatma Yükümlülüğünün Yerine Getirilmesinde Uyulacak Usul ve Esaslar Hakkında Tebliğ kapsamında hangi verilerini, neden, nasıl ve kimlerle paylaşarak işlediğimizi anlatır. Bu metin bir onay metni değildir, yalnızca seni bilgilendirir.

## 1. Veri sorumlusu

İletişim: koleksiyonum.destek@gmail.com

## 2. Hangi verileri işliyoruz?

– Hesap bilgileri: e-posta adresi, kullanıcı adı ve şifre. Şifre düz metin olarak tutulmaz, geri döndürülemeyen biçimde (hash) saklanır.
– Profil bilgileri: profil fotoğrafı, profilinde paylaştığın bilgiler ve gizlilik ayarların.
– İçerik ve etkileşimler: koleksiyonuna eklediğin film, dizi, kitap ve müzikler; puanların, notların, yorumların, tepkilerin, arkadaşlıkların ve bildirimlerin.
– Hesap etkinliği kayıtları: giriş yaptığın, siteyi açtığın ve içerik ekleme, düzenleme, silme, yorum ve arkadaşlık işlemlerini yaptığın tarih ve saat. Bu kayıtlarda IP adresin tutulmaz.
– Güvenlik kayıtları: aşırı deneme ve kötüye kullanımı önlemek için IP adresin, geri çevrilemeyen bir özete dönüştürülerek en fazla 1 gün tutulur.

Özel nitelikli kişisel veri (sağlık, din, siyasi görüş vb.) istemiyoruz. Bunları profiline, notlarına ya da yorumlarına yazmamanı öneririz.

## 3. Verilerini nasıl topluyoruz ve neden işliyoruz?

Verilerini kayıt formu, profil ve içerik ekleme ekranları gibi senin doldurduğun alanlardan ve site kullanılırken otomatik oluşan kayıtlardan, elektronik ortamda topluyoruz.

– Üyeliğini oluşturmak, giriş yapmanı sağlamak ve sitenin özelliklerini (koleksiyon, yorum, arkadaşlık, bildirim) sunmak. Hukuki sebep: bir sözleşmenin kurulması veya ifasıyla doğrudan ilgili olması (KVKK m.5/2-c).
– Hesap doğrulama ve şifre sıfırlama e-postaları göndermek. Hukuki sebep: KVKK m.5/2-c.
– Hizmetin güvenliğini sağlamak, kötüye kullanımı önlemek ve teknik sorunları gidermek. Hukuki sebep: temel hak ve özgürlüklerine zarar vermemek kaydıyla meşru menfaatimiz (KVKK m.5/2-f).
– Başvurularını yanıtlamak ve yasal yükümlülükleri yerine getirmek. Hukuki sebep: hukuki yükümlülüğün yerine getirilmesi (KVKK m.5/2-ç).

Verilerin bu amaçlar dışında kullanılmaz, satılmaz ve reklam için kullanılmaz.

Site yöneticisi, siteyi geliştirmek ve genel liste ve istatistikler hazırlamak için içerik bilgilerini bir yapay zekâ hizmetiyle (Anthropic şirketinin Claude hizmeti) analiz edebilir. Bu hizmete yalnızca içerik adları, durumlar, puanlar ve tarihler aktarılır; kişiler "Kişi 1" gibi numaralarla geçer. Kullanıcı adın, e-posta adresin, notların ve yorumların aktarılmaz. Yöneticiyle arkadaş olmayan gizli hesapların bilgileri yalnızca toplam ve ortalamalara katılır. Bu hizmetin sunucuları yurt dışındadır.

## 4. Diğer üyeler neleri görür?

Koleksiyonun, yorumların ve profilin gizlilik ayarlarına göre arkadaşlarına veya diğer üyelere görünür. Yorumlar, içerik sahibi ve onun arkadaşları tarafından görülebilir. Anonim yorumlarda yazarın kimliği, yorum tepkilerinde de tepki verenin kimliği diğer üyelere gösterilmez. Yorum yazarı ve içerik sahibi yorumu silebilir. Silinen yorum listeden kaldırılır; altındaki cevaplar korunur.

## 5. Çerezler ve tarayıcı depolaması

Site yalnızca oturumunu açık tutmak için zorunlu bir çerez kullanır. Bu çerez en fazla 7 gün geçerlidir ve çıkış yaptığında silinir. Ayarlarını hatırlamak için tarayıcı depolaması kullanılabilir. Reklam veya izleme amaçlı çerez kullanmıyoruz. Müzik oynatıcısındaki YouTube videoları Google'ın çerezlerini kullanabilir.

## 6. Saklama süresi ve silme

Hesap ve içerik verilerini hesabın açık olduğu sürece saklarız. Hesap etkinliği kayıtları 90 gün sonra, güvenlik kayıtları 1 gün sonra kendiliğinden silinir.

Hesabını Profilim sayfasındaki "Hesabımı sil" bölümünden şifrenle kendin silebilirsin. Hesabın ve koleksiyonun hemen silinir, bu işlem geri alınamaz. Başkalarının içeriklerine yazdığın yorumlar "Silinmiş hesap" adıyla kalır; istersen hesabını silmeden önce yorumlarını kendin silebilirsin. Dilersen koleksiyonum.destek@gmail.com adresine de yazabilirsin; bu durumda hesabın 30 gün içinde silinir.

E-posta adresi 7 gün içinde doğrulanmayan ve içeriği olmayan hesaplar kendiliğinden silinir.

## 7. Hakların

KVKK m.11 uyarınca şunları isteyebilirsin:

– Verilerinin işlenip işlenmediğini öğrenmek ve işlenmişse bilgi istemek.
– İşlenme amacını ve amaca uygun kullanılıp kullanılmadığını öğrenmek.
– Yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilmek.
– Eksik veya yanlış işlenmiş verilerin düzeltilmesini istemek.
– Şartları oluştuğunda verilerinin silinmesini veya yok edilmesini, bu işlemlerin aktarıldığı üçüncü kişilere bildirilmesini istemek.
– Verilerinin yalnızca otomatik sistemlerle analiz edilmesiyle aleyhine bir sonuç çıkmasına itiraz etmek.
– Kanuna aykırı işleme nedeniyle zarara uğradıysan zararının giderilmesini istemek.

Başvurunu, kayıtlı e-posta adresinden koleksiyonum.destek@gmail.com adresine yazarak yapabilirsin. Başvurunu en geç otuz gün içinde ücretsiz olarak yanıtlarız. 

## 8. Güvenlik ve değişiklikler

Bağlantılar HTTPS ile şifrelenir, şifreler hash'lenerek saklanır ve verilere erişim yetkiyle sınırlıdır. Bu metni zaman zaman güncelleyebiliriz, güncel hali her zaman bu sayfadadır ve üstteki tarih değişir.$metin$,title_en='Privacy policy',body_en=$metin$This English version is provided for convenience. The Turkish version is the binding text; if the two differ, the Turkish version applies.

Last updated: 30/12/2026

When you use Koleksiyonum, some of your personal data is processed. This text explains which data we process, why, how and with whom we share it, under Article 10 of the Turkish Personal Data Protection Law No. 6698 (KVKK) and the Communiqué on the Obligation to Inform. It is not a consent form; it is only here to inform you.

## 1. Data controller

Contact: koleksiyonum.destek@gmail.com

## 2. What data do we process?

– Account details: e-mail address, username and password. The password is not kept as plain text; it is stored in an irreversible (hashed) form.
– Profile details: your profile photo, the information you share on your profile and your privacy settings.
– Content and interactions: the films, series, books and music you add to your collection; your ratings, notes, comments, reactions, friendships and notifications.
– Account activity records: the date and time you signed in, opened the site, and added, edited or deleted content, commented or managed friendships. Your IP address is not kept in these records.
– Security records: to prevent excessive attempts and misuse, your IP address is turned into an irreversible digest and kept for at most 1 day.

We do not ask for special categories of personal data (health, religion, political opinion, etc.). We recommend that you do not write them in your profile, notes or comments.

## 3. How do we collect your data and why do we process it?

We collect your data electronically, from the places you fill in yourself, such as the sign-up form, your profile and the add-item screens, and from records created automatically while the site is used.

– To create your membership, let you sign in and provide the site's features (collection, comments, friendships, notifications). Legal basis: it is directly related to establishing or performing a contract (KVKK Art. 5/2-c).
– To send account verification and password reset e-mails. Legal basis: KVKK Art. 5/2-c.
– To keep the service secure, prevent misuse and fix technical problems. Legal basis: our legitimate interest, provided that it does not harm your fundamental rights and freedoms (KVKK Art. 5/2-f).
– To answer your requests and meet legal obligations. Legal basis: fulfilling a legal obligation (KVKK Art. 5/2-ç).

Your data is not used for any other purpose, is not sold and is not used for advertising.

The site administrator may analyse content details with an artificial intelligence service (Claude, by Anthropic) in order to improve the site and prepare general lists and statistics. Only content titles, statuses, ratings and dates are sent to this service; people appear as numbers such as "Person 1". Your username, e-mail address, notes and comments are not sent. The details of private accounts that are not friends with the administrator are included only in totals and averages. This service's servers are located abroad.

## 4. What can other members see?

Your collection, comments and profile are visible to your friends or to other members depending on your privacy settings. Comments can be seen by the owner of the item and the owner's friends. The identity of the author of an anonymous comment, and of people who react to comments, is not shown to other members. The author of a comment and the owner of the item can delete it. A deleted comment is removed from the list; the replies under it are kept.

## 5. Cookies and browser storage

The site uses only one essential cookie, to keep you signed in. It is valid for at most 7 days and is deleted when you sign out. Browser storage may be used to remember your settings. We do not use advertising or tracking cookies. YouTube videos in the music player may use Google's cookies.

## 6. Retention and deletion

We keep your account and content data for as long as your account is open. Account activity records are deleted automatically after 90 days, and security records after 1 day.

You can delete your account yourself with your password, under My profile, "Delete my account". Your account and your collection are then deleted immediately and this cannot be undone. Your comments on other people's items stay under the name "Deleted account"; you can delete them yourself before deleting your account. If you prefer, you can also write to koleksiyonum.destek@gmail.com; your account is then deleted within 30 days.

Accounts whose e-mail address is not verified within 7 days and that have no content are deleted automatically.

## 7. Your rights

Under KVKK Article 11 you can ask us to:

– Tell you whether your data is processed and, if so, give you information about it.
– Tell you the purpose of the processing and whether the data is used accordingly.
– Tell you the third parties in Türkiye or abroad to whom it is transferred.
– Correct data that is incomplete or inaccurate.
– Delete or destroy your data when the conditions are met, and notify the third parties to whom it was transferred of these actions.
– Consider your objection to a result against you that arises solely from the analysis of your data by automated systems.
– Compensate your damage if you suffered any because of unlawful processing.

You can make a request by writing to koleksiyonum.destek@gmail.com from your registered e-mail address. We answer your request free of charge within thirty days at the latest.

## 8. Security and changes

Connections are encrypted with HTTPS, passwords are stored hashed, and access to data is limited by authorisation. We may update this text from time to time; the current version is always on this page and the date at the top changes.$metin$,revision=revision+1,updated_at=now()
 WHERE singleton AND md5(body)='44fb637251bd11753e24259e0197cc11' RETURNING *
)
INSERT INTO collection.privacy_versions(revision,title,body,title_en,body_en) SELECT revision,title,body,title_en,body_en FROM updated;
