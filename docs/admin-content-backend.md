# Admin, duyurular ve gizlilik metni — bağımsız backend

Bu aşama yalnız deneme uygulamasına aittir. Eski Supabase duyuruları, okunma kayıtları ve gizlilik metni kendiliğinden kopyalanmaz. Gerçek veri aktarımı daha sonra yapılacaktır. Yeni metin uydurulmaz: ilk gizlilik metni, yönetici yayımlayana kadar boştur ve arayüz bunu açıkça belirtir.

## Yönetim

Profilim → Admin başlangıçta kapalıdır. `+` ile açınca **Duyurular** ve **Gizlilik politikasını düzenle** bölümleri görünür. Bunlar da seçilince açılır.

Duyuru paylaş: başlık, metin ve isteğe bağlı simge → Önizle → Yayımla. Düzenleme aynı kimliği ve yayın tarihini korur; daha önce okuyanlara tekrar okunmamış sayılmaz. Silme ayrıca onay ister ve duyuruyu tüm kullanıcıların Yenilikler listesinden kaldırır. Eski sürümle düzenleme/silme 409 hatası verir; taslak korunur.

Gizlilik metninde başlık ve metin düzenlenir, önizlenir ve yayımlanır. Paragraflar boş satırla, başlıklar `## ` ile ayrılır. E-posta adresleri mailto bağlantısına dönüşür. HTML çalıştırılmaz. Her yayımlanan sürüm `privacy_versions` tablosunda saklanır; normal kullanıcıya editör kimliği veya eski sürümler verilmez. Footer'daki Gizlilik politikası düğmesi güncel metni açar; okuma API'si giriş gerektirmez.

## Bildirimler / Yenilikler

Bildirimlerim her açılışta kişisel **Bildirimler** sekmesini gösterir; duyurular ayrı **Yenilikler** sekmesindedir. İki sekmenin okunmamış sayısı ayrı, zil sayacı toplamdır. Okudum yalnız oturum sahibinin kaydını değiştirir. Yeni hesaplar mevcut duyuruları görebilir. E-posta gönderilmez.

Sayaçlar görünür sayfada yaklaşık 30 saniyede ve odaklanınca yenilenir. Yenilikler ilk sayfası 30 saniyede yenilenir; kullanıcı daha eski sayfaları açtıysa okuduğu listenin sıfırlanmaması için manuel Yenile veya yeniden odaklanma beklenir. Yönetim işlemleri aynı tarayıcıda değişiklik olayı yayınlar.

## Yetki kurulumu

`016_admin_content.sql` boş `collection.admins` tablosunu oluşturur. Kullanıcı adına veya e-postanın kodda sabitlenmesine dayanan otomatik admin ataması yoktur. Uygulama rolünün bu tabloyu okuma/yazma veya kendine yetki verme hakkı bulunmaz. Veritabanı fonksiyonu her yönetim isteğinde doğrulanmış oturumun UUID'sini kontrol eder.

Operatör doğrulanmış, aktif deneme hesabına açıkça yetki verebilir. `deploy/staging/grant-admin.sh` sunucuya aktarıldıktan ve migration uygulandıktan sonra:

```bash
sudo bash /home/ubuntu/koleksiyonum-staging/deploy/staging/grant-admin.sh
```

E-posta istemine hesabın adresi yazılır. Betik tam bir eşleşme arar, doğrulama/aktiflik kontrolü yapar ve UUID'yi kaydeder. Kullanıcı adı/e-posta sonradan değişse de rol aynı hesaba bağlıdır. Bu betik CI sırasında çalıştırılmaz. Yetki kaldırma, sunucu operatörünün ilgili UUID için `collection.admins` kaydını silmesiyle yapılır; devre dışı kullanıcıların oturumları zaten reddedilir.

## Dosyalar ve kontroller

- `016_admin_content.sql`: admin listesi, duyurular, okundu kayıtları, güncel gizlilik metni ve sürüm geçmişi; dar yetkili `collection.content` fonksiyonu.
- `backend/src/content.js`: oturum, CSRF/kaynak, gövde boyutu ve alan doğrulaması; genel okuma ile admin yazmalarını ayırır.
- `AdminContent.jsx`: kapalı yönetim bölümleri, düzenleme ve önizleme; normal hesapta gösterilmez.
- `Announcements.jsx`, `NotificationsDialog.jsx`, `useNotificationCount.js`: ayrı akışlar ve sayaçlar.
- `PolicyDialog.jsx`: güncel metni güvenli React metin çıktısıyla gösterir.
- `tests/independentContent.test.js`: admin olmayan hesabın reddi (kullanıcı adı feyza olsa da), role doğrudan erişimin engeli, CSRF, kullanıcıya özel okundu, sürüm çakışması, gizlilik sürümleri, yetki iptali ve devre dışı hesap.

Geçici yerel hesaplarla mobil tarayıcı kontrolünde önizleme/yayınlama, ayrı Yenilikler sekmesi, Okudum, gizlilik editörü ve tıklanabilir e-posta doğrulandı. Test duyuruları gerçek sunucuya yayımlanmadı.
