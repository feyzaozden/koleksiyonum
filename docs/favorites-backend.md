# Bağımsız backend: Favoriler

Favoriler, kategori ayrımı olmayan dört karttır. Bilgisayarda dört sütun, telefonda iki sütun gösterilir. Kullanıcı boş karta basarak kendi koleksiyonundan seçim yapabilir veya içeriğin üç noktasındaki **Favorilere ekle / Favorilerden çıkar** işlemini kullanabilir. Ziyaretçi yalnız görünür favorileri açabilir; yönetim düğmeleri gösterilmez.

## Veri ve yetki

Yeni tablo/kopya kayıt yoktur. `collection.items.featured_at` NULL ise normal içerik, tarih varsa favoridir. Sıralama favoriye eklenme zamanı ve eşitlikte içerik kimliğidir. Kaldırıp yeniden eklenen içerik sona gelir. Başlık/not/afiş gibi bilgiler aynı içerikten okunur. Favoriden çıkarmak yalnız işareti kaldırır, içeriği silmez. İçeriği silmek favori görünümünden de kaldırır.

`backend/migrations/015_favorites.sql`, oturumu doğrulayan `collection.favorites` fonksiyonunu ekler. Ekleme ve kaldırma sahibiyle sınırlandırılır. Dört sınırı kategoriye göre değil kullanıcıya göredir. Hesap bazlı transaction advisory lock, kontrol ve güncellemenin aynı anda gelen isteklerde sırayla işlemesini sağlar. İçerik yazma/silme fonksiyonlarıyla aynı kilit anahtarı kullanılır. Zaten ekli favoriyi tekrar eklemek veya kaldırılmış favoriyi tekrar kaldırmak etkisizdir; sürümü değiştirmez. Gerçek değişiklikte revision artırılır.

Listeleme mevcut profil görünürlüğü kontrolünü kullanır: sahibi, kabul edilmiş arkadaş veya açık profil için giriş yapmış üye. Bekleyen arkadaşlık yeterli değildir; kaldırılan arkadaşlığın sonraki istekleri reddedilir. Oturumsuz erişim yoktur. API özel hesap bilgileri veya tepki sahibi kimliklerini döndürmez.

Bu migration yalnız bağımsız PostgreSQL sistemine CI üzerinden uygulanır. Supabase SQL Editor'da çalıştırılmaz; eski canlı veriler bu aşamada aktarılmaz. Gelecek aktarımda dört sınırını aşan eski kayıtlar önceden raporlanmalıdır; sessizce silinmez.

## Dosyalar

- `backend/src/favorites.js`: GET list, POST add/remove; oturum, kaynak/CSRF, kimlik ve alan doğrulaması.
- `src/independent/Favorites.jsx`: ortak dört kart, seçim ve içerik ayrıntı pencereleri; ziyaretçi verisini yetkili API'den okur.
- `src/independent/main.jsx`: kendi koleksiyonundaki durumu başarılı API yanıtıyla günceller. Başarısız işlem eklenmiş gibi gösterilmez.
- `ItemMenu.jsx` ve `MusicLibrary.jsx`: tüm içerik kategorilerinde favori işlemleri.
- `SocialDialog.jsx`: erişilebilir ziyaretçi profiline ortak Favoriler bölümünü ekler.
- `src/independent/styles.css`: yalnız bağımsız uygulamadaki favori görünümü.

## Doğrulama

`tests/independentFavorites.test.js`: oturum/CSRF, başka sahibin içeriği, aynı kategoriden dört favori, beşinci isteğin reddi, tekrarlı işlemler, açık/gizli hesap, bekleyen/kabul edilmiş/kaldırılmış arkadaşlık, içeriklerin korunması ve devre dışı hesap.

Yerel geçici veritabanıyla Playwright kontrolü: dört boş alan, seçim penceresinden ekleme, üç nokta menüsünden beşinci favorinin reddi, kaldırma, ayrıntı penceresi, sayfa yenilemesinde kalıcılık, 390px ekranda ikiye iki ve 1280px ekranda dört sütun. Yatay taşma ve JavaScript hatası görülmedi.
