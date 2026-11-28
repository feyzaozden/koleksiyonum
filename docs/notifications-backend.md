# Kendi backendimizde bildirimler

Bu aşama deneme uygulamasına aittir. Canlı Supabase verileri henüz taşınmadı. `012_notifications.sql` kendi PostgreSQL veritabanımıza CI üzerinden uygulanır; Supabase SQL Editor'de çalıştırılmaz.

## Neler var?

- İçerik ve yorum beğenisi/beğenmemesi, yorum, yanıt, arkadaşlık isteği ve arkadaşlık kabulü için bildirim.
- Açık hesabı doğrudan arkadaş eklemek de karşı tarafa bildirim oluşturur.
- Üstte Bildirimlerim düğmesi ve okunmamış sayı rozeti.
- Okundu düğmesi yalnız okundu durumunu değiştirir; sayfa açmaz.
- Bildirime dokunmak ilgili içeriği açar. Yorum/yanıt bildiriminde hedef yorum vurgulanır. Tüm yorumları göster seçeneğiyle baştan okunabilir.
- Arkadaşlık isteği arkadaşlar/istekler bölümünü, kabul bildirimi ilgili profili açar.

## Nasıl çalışıyor?

PostgreSQL trigger'ları, asıl işlemle aynı transaction içinde bildirim oluşturur. Örneğin yorum kaydedilemezse bildirimi de kaydedilmez. Tarayıcı ayrıca “bildirim oluştur” isteği göndermediği için kendi adına sahte bildirim üretemez.

`backend/migrations/012_notifications.sql` tablo, trigger ve kontrollü okuma fonksiyonlarını kurar. `backend/src/notifications.js` oturumu, istek alanlarını ve okundu işleminin kaynağını doğrular. Uygulama rolü bildirim tablosuna doğrudan erişemez; yalnız kendi oturumuna ait kayıtları okuyabilir.

`src/independent/NotificationsDialog.jsx` listeleme, sayfalama, okundu ve hedef açma işlemlerini yönetir. `notificationClient.js` istekleri ve Türkçe metinleri içerir. `useNotificationCount.js`, sayfa görünürken 30 saniyede bir ve pencereye dönüldüğünde rozeti günceller. Bildirim listesi açıldığında veya Yenile düğmesine basıldığında güncellenir. Bu, site içi bildirimdir; tarayıcı kapalıyken telefon bildirimi veya e-posta göndermez.

Tepki veren kişinin kimliği API yanıtına dahil edilmez. Anonim yorum ve yanıt bildirimleri de kullanıcı adı/profil kimliği içermez. Profil adıyla yazılan yorumlarda kullanıcı adı gösterilir.

Aynı oy tekrar gönderildiğinde yeni bildirim oluşmaz. Oy değişirse mevcut bildirimin tepki değeri güncellenir; okunmuş durum sıfırlanmaz. Oyu kaldırıp yeniden eklemek de yeni uyarı oluşturmaz. Silinen içerik/yorum bildirimleri kaldırılır. Arkadaşlık bittiyse artık erişilemeyen yorum bildirimleri listeden ve okunmamış sayısından gizlenir; eski bir bildirim bağlantısı erişimi aşamaz.

Eski olaylar için topluca bildirim üretilmez. Yayından sonraki yeni olaylarla çalışır. Duyurular henüz bu sisteme taşınmadı.

## Kontrol

`tests/independentNotifications.test.js` geçici dört hesapla şu senaryoları doğrular: alıcıya özel erişim, anonimlik, okundu/oy değişimi, tekrarları önleme, yorum hedefine erişim, arkadaşlık bildirimleri, silme ve erişim kaybı, 30'luk sayfalama.

Deneme: arkadaş iki hesaptan birinin içeriğine tepki veya anonim yorum bırak. Diğer hesapta Bildirimlerim'i aç. Önce Okundu ile yönlenmeden işaretlemeyi, sonra metne tıklayarak içeriğe gitmeyi dene. Gizli hesaba istek ve açık hesabı doğrudan ekleme akışlarını da kontrol et.
