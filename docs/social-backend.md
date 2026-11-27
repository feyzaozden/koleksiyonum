# Hesap gizliliği ve arkadaşlık: kendi backendimiz

Bu aşama yalnız `staging` dalındaki bağımsız uygulamaya aittir. Ana sitenin Supabase verileri taşınmadı. SQL dosyasını Supabase SQL Editor'de çalıştırma; CI, kendi PostgreSQL veritabanına uygular.

## Nasıl çalışır?

1. Kullanıcı **Profilim → Hesap gizliliği** bölümünden açık veya gizli hesabı seçer. Seçim hemen kaydedilir. Mevcut hesapların gizlilik değeri korunur, yeni hesaplar varsayılan olarak gizlidir.
2. **Keşfet ve arkadaşlar → Kullanıcı ara**, kullanıcı adında arama yapar. Sonuçlarda e-posta veya özel biyografi yer almaz.
3. Gizli hesaba istek onay bekler. Açık hesaba istek doğrudan karşılıklı arkadaşlık oluşturur; gönderen hesabın gizli olması bunu değiştirmez.
4. Gelen isteği yalnız alıcı kabul edebilir. Alıcı reddedebilir, gönderen geri çekebilir; iki taraf da arkadaşlığı kaldırabilir. Karşılıklı gönderilmiş istekler karşılıklı onay sayılır.
5. Açık profilin içeriklerini giriş yapmış, e-postasını doğrulamış kullanıcılar görebilir. Gizli profilin içerikleri, biyografisi ve fotoğrafı yalnız kendisine ve arkadaşlarına açılır.
6. Gizliye geçiş yeni görüntüleme isteklerinde hemen uygulanır. Mevcut arkadaşlıkları bozmaz; bekleyen istekleri otomatik kabul etmez. Daha önce birine gösterilmiş bilginin kopyasını geri almak mümkün değildir.

## Dosyalar ve sorumlulukları

| Dosya | Görevi |
| --- | --- |
| `backend/migrations/010_social.sql` | Gizlilik, arkadaşlık ve ziyaretçi erişim kurallarını PostgreSQL'de uygular. |
| `backend/src/social.js` | HTTP isteğini doğrular; oturum çerezini kullanarak SQL fonksiyonunu çağırır. |
| `backend/src/app.js` | `/api/collection/social/*` isteklerini bu modüle yönlendirir. |
| `src/independent/PrivacyForm.jsx` | Profilim'deki gizlilik seçimi. |
| `src/independent/SocialDialog.jsx` | Arama, arkadaşlar/istekler ve ziyaretçi profili. |
| `tests/independentSocial.test.js` | Ayrı, geçici veritabanında üç hesapla yetki ve arkadaşlık testleri. |

Örnek: arkadaşlık isteğine bastığında tarayıcı yalnız hedef kullanıcının kimliğini gönderir. İsteği gönderen kişi sunucuda oturumdan bulunur. Tarayıcı `accepted` veya gönderen kullanıcı kimliğini seçemez. PostgreSQL hedef hesabın açık/gizli ayarına bakar ve sonucu belirler.

Uygulama veritabanı rolünün tablolara doğrudan erişimi yoktur. Yetkiler kontrollü fonksiyonlarla uygulanır. Kullanıcı çiftine alınan işlem kilidi ve benzersiz çift indeksi aynı anda gelen isteklerin iki ayrı arkadaşlık oluşturmasını engeller. Gizlilik güncellemeleri profil sürümü ile korunur; eski form yeni ayarın üzerine yazamaz.

Arkadaşlık isteği gönderimi hesap başına 15 dakikada 50 ile sınırlandırılır. Arama ve içerikler sayfalanır. Fotoğraf dahil her ziyaretçi isteğinde erişim yeniden doğrulanır. Ekrandaki düğmeyi gizlemek tek başına güvenlik sağlamaz; asıl kontrol backend ve veritabanındadır.

## Deneme sırası

- İki ayrı deneme hesabını farklı tarayıcılarda aç.
- İkisi de gizliyken arama → istek → kabul akışını dene. Kabul öncesi içerikler açılmamalı, sonrası iki yönde açılmalı.
- Arkadaşlığı kaldır; içerik erişimi yeniden kapanmalı.
- Bir hesabı açık yap; diğeri profilini görebilmeli ve ekleyince doğrudan arkadaş olmalı.
- Açık hesaptan gizli hesaba istek gönder; onay beklemeli.
- İstek reddetme ve geri çekmeyi üç nokta menüsünden dene.

Bu aşamada arkadaşlık bildirimi, yorum ve beğeni sistemi bağımsız backende henüz eklenmedi. İstekler **Arkadaşlar ve istekler** bölümünde görülür. Ekranı yeniden açınca güncel durum yüklenir; anlık bildirim bağlantısı yoktur.
