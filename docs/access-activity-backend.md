# Giriş ve site açılışı kayıtları — bağımsız backend

Aktivite geçmişi giriş ve sayfa açılışlarının yanında içerik, yorum, tepki, arkadaşlık ve admin hesap kısıtlama işlemlerini de kapsar. Eski Supabase günlükleri kopyalanmadı; kurulumdan önceki olaylar uydurulmaz.

## Hesap yönetimi (019)

**Profilim → Admin → Hesap yönetimi**: tam kullanıcı adıyla ara, istediğin kısıtlamaları seç, değişiklikleri gözden geçirip onayla. Kısıtlamaları kaldırmak aynı ekrandan yapılır. Kendi hesabın ve diğer yönetici hesapları bu ekrandan kısıtlanamaz.

- Yeni içerik ekleme: manuel, TMDB ve müzik yollarının hepsinde engellenir. Mevcut içerikleri düzenleme/silme serbesttir.
- Yorum/yanıt ekleme: yeni yorumlar engellenir; mevcut yorumları silme hakları korunur.
- Tepki ekleme/değiştirme: içerik ve yorum tepkileri engellenir; mevcut tepkiyi geri çekme serbesttir.
- Hesabı tamamen durdurma: giriş ve kimlik gerektiren işlemler kapanır. Oturumlar ve e-posta işlem bağlantıları iptal edilir. Hesap yeniden açılsa bile eski oturumlar geri gelmez; kullanıcı tekrar giriş yapar. Mevcut veriler silinmez. Kısmi kısıtlamalar, ayrıca kaldırılmadıkça hesabı yeniden açınca da geçerlidir.

`backend/migrations/019_account_controls.sql`, `accounts.users` tablosuna üç boolean kısıt ve bağımsız `controls_revision` ekler; tamamen durdurma için mevcut `disabled_at` kullanılır. Yeni hesaplar kısıtsızdır. Tablo tetikleyicileri bütün ekleme yollarını kontrol eder. `require_actor` kullanıcı satırını transaction boyunca paylaşımlı kilitler; admin değişikliği önceden yetkilendirilmiş işlemlerin bitmesini bekler. Değişiklik tamamlandıktan sonraki istekler yeni ayarları kullanır.

`backend/src/accountControls.js`: admin yetkisi SQL içinde her istekte denetlenir; POST için kaynak/CSRF, alan türü ve boyut kontrolleri vardır. Kaydetme kullanıcı UUID'si ve okunan sürümle yapılır; eski sürüm 409 döndürür. Normal kullanıcı ayar okuyamaz veya değiştiremez. İsim değişikliği kaydetme hedefini değiştirmez.

`src/independent/AccountControls.jsx` arama, onay ve ayar ekranıdır. Her gerçek ayar değişikliği `account_controls_changed` olarak adminin kimliği, hedef hesap ve önceki/yeni bayraklarla aktivite geçmişine yazılır. Aynı ayarı tekrar kaydetmek yeni olay oluşturmaz. Metin, e-posta, parola ve oturum anahtarı günlüğe eklenmez. Günlüğün mevcut 90 günlük saklama politikası korunur.

`tests/independentAccountControls.test.js`: admin/CSRF/alan/sürüm kontrolleri, kısmi kısıtların bağımsızlığı, katalog ve müzik tablosu koruması, silme/geri çekme hakları, hesap durdurma, oturum ve bağlantı iptali, yeniden açma, yetki kaldırılması ve işlem geçmişi.

## İşlem kayıtları (018)

`backend/migrations/018_operation_activity.sql`, mevcut tabloya olay türleri ve sınırlı `details` alanı ekler. `require_actor` doğrulanmış kullanıcıyı yalnız mevcut transaction için belirler; tablo tetikleyicileri gerçek değişiklikleri aynı transaction içinde kaydeder. İstek geri alınırsa kayıt da geri alınır. Runtime rolü tabloları doğrudan değiştiremez; HTTP isteğinden aktör kimliği kabul edilmez. Aktör bağlamı sonraki bağlantı kullanımına taşınmaz. Kimlik doğrulanmamış bakım/aktarım işlemleri kullanıcı aktivitesi gibi gösterilmez.

- İçerik ekleme, güncelleme ve silme: başlık (en fazla 200 karakter), kategori ve içerik kimliği. Manuel, katalog ve müzik akışları aynı tabloda kapsanır. İlerleme, afiş ve favori değişimleri içerik güncellemesi olarak görünür.
- Yorum/yanıt ekleme ve yorum silme: içerik, yorum ve varsa üst yorum kimliği. Yorum metni kopyalanmaz.
- İçerik/yorum tepkileri: önceki ve yeni tepki; kaldırılınca yeni değer null olur. Aynı tepkinin tekrarı olay oluşturmaz.
- Arkadaşlık isteği, kabul (açık hesaba doğrudan ekleme dahil) ve kaldırma: diğer kullanıcı adı, önceki/yeni durum. Gelen isteğin reddi ve gönderilen isteğin iptali kaldırma olayıdır.

Yalnız revision değişmesi kayıt üretmez. İçerik silinmesinin zincirleme temizlediği yorum/tepkiler veya silinen yorumun tepkilerinin temizlenmesi ayrı kullanıcı işlemleri gibi yazılmaz. Önceden kaydedilmiş işlem bilgileri içerik silinse de 90 günlük süre içinde kalır. Eski kayıtların temizliği yeni işlem kaydında da çalışır.

Admin ekranının adı **Profilim → Admin → Aktivite kayıtları** oldu. Kullanıcı ve olay filtreleri korunur; işlem ayrıntıları da listelenir. Normal kullanıcıya dönen yorum/tepki API'leri değişmedi; anonim kimlikler yalnız yetkili admin geçmişinde aktör olarak görülebilir. Geçmiş API'si her istekte admin yetkisini kontrol eder. Gizlilik metni gerçek veri işleme uygulamalarıyla uyumlu tutulmalıdır.

`tests/independentOperationActivity.test.js`: gerçek PostgreSQL fonksiyonlarıyla değişiklikler, tekrarlar, yetkisiz işlemler, rollback, anonim görünüm, silme zincirleri, özel metinlerin günlüğe kopyalanmaması ve bakım işlemlerinin yanlış kullanıcıya bağlanmaması.

## Olaylar

| Olay | Kaynak | Anlamı |
|---|---|---|
| `auth_login` | `server` | Başarılı kimlik doğrulaması sonrası yeni oturum oluşturuldu. Yerel doğrulamasız kayıt laboratuvarında ilk kayıt sonrası otomatik oturum da buna dahildir. |
| `site_opened` | `client_reported` | Oturumu açık kullanıcı bağımsız koleksiyon uygulamasını yeni bir HTML belgesinde açtı. |
| `page_reloaded` | `client_reported` | Aynı uygulama tarayıcıda yenilendi. |

Başarısız giriş, `/auth/session` kontrolü ve parola değişikliğiyle yapılan oturum döndürme yeni giriş kaydı oluşturmaz. Uygulama içi kategori değiştirme, Listeyi yenile ve modal açma yeni ziyaret değildir. Sekme kapatma güvenilir biçimde izlenmez. Açık sekmeye geri dönmek yeni açılış sayılmaz. BFCache aynı belgeyi geri getirirse aynı ziyaret kimliği korunur; yeni bir belge oluşursa back_forward bilgisiyle açılış kaydı olabilir.

Tarayıcı bildirimleri kesin giriş kanıtı değildir. Ağ, engelleyici veya JavaScript kapalı olması nedeniyle eksik kalabilir; kullanıcı kendi bildirimlerini taklit edebilir. Bu nedenle kaynak ayrı saklanır ve admin ekranında gösterilir. Giriş kaydı ise tarayıcıdaki ziyaret bildiriminin başarısına bağlı değildir. İki tür kaydı toplayıp “giriş sayısı” diye yorumlama.

## Teknik yapı

- `backend/migrations/017_access_activity.sql`: `collection.access_activity` tablosu, giriş sarmalayıcısı, ziyaret kaydı ve admin listeleme fonksiyonları. Tablo RLS ile kapalıdır; uygulama rolü doğrudan okuyamaz/yazamaz.
- Mevcut `accounts.issue_session` uygulaması iç fonksiyona taşınır; yeni sarmalayıcı yalnız başarılı oturumda kayıt ekler. Oturum ve kayıt aynı transaction içindedir. İç fonksiyonun runtime rolüne doğrudan çağrı yetkisi kaldırılır. Mevcut oturumlar silinmez.
- `backend/src/activity.js`: giriş gerektiren ziyaret POST'u; kaynak/CSRF ve alan kontrolü. Kullanıcı kimliği oturumdan, zaman veritabanından gelir. Tarayıcı actor/action/origin/timestamp belirleyemez. Listeleme her istekte admin rolünü kontrol eder.
- `src/independent/useSiteVisit.js`: belge başına rastgele UUID, görünür ve oturum açmış sayfada gönderim. Yerel depolama kullanılmaz. Sunucu kullanıcı+belge kimliğiyle tekilleştirir. React tekrarları ve yeniden denemeler aynı belgeyi çoğaltmaz. En fazla üç ağ denemesi yapılır; hata uygulamayı kullanmayı engellemez.
- `src/independent/AccessHistory.jsx`: Profilim → Admin → Giriş ve ziyaret kayıtları. Tam kullanıcı adı (büyük/küçük harf duyarsız), olay türü, 50 kayıtlık sayfalama; tarihler açıkça Europe/Istanbul saatinde gösterilir. Boş kullanıcı filtresi tüm hesapları gösterir. Bulunamayan kullanıcı ile olay kaydı bulunmayan kullanıcı ayrı açıklanır.

Parola, oturum anahtarı/hash'i, IP adresi, user-agent, sayfa URL'si, yazılan form içerikleri veya tıklama kaydı saklanmaz. Belge UUID'si oturum anahtarı değildir; admin API'si bunu da döndürmez.

## Saklama ve sınırlar

Önceki sistemdeki 90 günlük süre korunur. Admin yalnız son 90 günü görür. Daha eski kayıtlar yeni başarılı giriş veya yeni ziyaret kaydı sırasında temizlenir; bu aşamada ayrı bir zamanlanmış gece temizliği yoktur. Site kullanılmazsa eski satırların fiziksel temizliği bir sonraki yeni kayıtla yapılır. Bu temizlik içeriklere, yorumlara veya arkadaşlıklara dokunmaz.

Ziyaretler hesap başına 15 dakikada 100 yeni belgeyle sınırlıdır. Aynı belgenin tekrar bildirimi kota dolu olsa da yeni kayıt oluşturmaz. Sunucu girişleri mevcut giriş denemesi sınırlarını kullanır.

## Kontrol

1. Deneme sitesinden çıkıp e-posta/şifreyle yeniden giriş yap: **Giriş / yeni oturum — Sunucu doğrulaması**.
2. Koleksiyon sayfasını aç: **Site açıldı — Tarayıcı bildirimi**.
3. Sayfayı yenile: **Sayfa yenilendi**; yeni giriş değil.
4. Sekmeyi kapatıp yeni sekmede yeniden aç: yeni **Site açıldı**.
5. Profilim → Admin → Giriş ve ziyaret kayıtları bölümünde kullanıcı adını ara.

`tests/independentAccessActivity.test.js`: gerçek parola doğrulamasıyla başarılı/başarısız giriş, oturum kontrolü ve şifre değişikliği ayrımı, tekrar ziyaret tekilleştirme, sahte alan/CSRF reddi, hız sınırı, admin erişimi ve yetki iptali, kullanıcı/olay filtreleri, sayfalama, 90 günlük temizlik.

Mobil Playwright kontrolü geçici yerel veritabanında yeni sayfa, yenileme, yeni sekme, uygulama içi yenilemenin tekilleştirilmesi ve admin filtrelerini doğrular. Gerçek kullanıcı adına sahte giriş yapılmadı veya test ziyareti yazılmadı.
