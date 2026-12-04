# Veri taşıma provası — ilk uyumluluk kontrolü

## Yerel PostgreSQL provası (1 Aralık 2026)

`scripts/full-rehearsal.mjs` veritabanı ve Storage klasörlerini alır; checksum kontrollerinden sonra yalnız localhost'a açık, rastgele parolalı ayrı PostgreSQL 17 konteyneri oluşturur. Sunucu/Supabase bağlantı bilgisi kabul etmez. `scripts/serve-rehearsal.mjs` bu veritabanıyla uygulamayı localhost:4319 üzerinde açar. E-posta gönderimi kapalıdır. Çıktı ve yerel bağlantı bilgileri Git'in yok saydığı `backups/full-...` içindedir; bu dosyaları paylaşma.

Şu prova hazır: `backups/full-2026-12-01T13-50-13-864Z`. Önce http://localhost:4319/auth-test üzerinden mevcut e-posta/şifreyle giriş yap; sonra http://localhost:4319/collection-app adresini aç. Prova uygulaması terminal kapatılırsa şu komutla açılır:

```powershell
node scripts/serve-rehearsal.mjs backups/full-2026-12-01T13-50-13-864Z/runtime.local.json
```

Doğrulanan sayılar: 13 hesap/profil ve eski parola hash'i, 877 içerik, 17 arkadaşlık, 101 içerik tepkisi, 28 yorum, 14 yorum tepkisi; 5 profil fotoğrafı, 1 liste kapağı ve 5 liste üyeliği. 9 duyuru için 117 okundu ilişkisi var. Liste sahipliği kontrolünde hatalı bağlantı yok. Oturumsuz koleksiyon erişimi 401 döndürüyor; veritabanı sağlık kontrolü başarılı.

76 eski bildirim yeni yapıya yüklendi. Hedef içeriği olmayan/eski arkadaşlık yapısındaki 1 bildirim arşivde tutuldu. Eski günlükler, bakım/aktiflik bilgileri ve kaynak satırları özel `migration_archive` şemasında korunur; uygulama rolünün doğrudan erişimi yoktur. Eski oturumlar/token'lar arşive alınmaz. Kaynak Storage dosyalarının 9'u da arşivde birebir korunur; profil/liste görsellerinin uygulama kopyaları güvenli WebP olarak yeniden kodlanır. Eski genel müzik kapak dosyaları arşivde korunmuştur; mevcut bağımsız arayüzde genel kapak gösterimi henüz bağlanmamıştır.

İçerik, yorum ve liste kimlikleri korunur. Duyuru kimlikleri yeniden eşlenir. Identity sayaçları aktarılan en yüksek kimliğe ayarlanır. Geçmiş veriler yüklenirken bildirim tetikleyicileri yalnız ayrı prova veritabanında kapatılır ve yükleme bitince açılır. Kullanıcı aktivitesi üretilmez.

Bu aşama canlı geçiş onayı değildir. Gerçek şifreyle giriş kontrolü kullanıcıya aittir; başkası adına giriş yapılmadı. Eski günlüklerin admin ekranında gösterimi, genel müzik kapağı, kaynak/ hedef alan eşitliğinin kapsamlı kontrolü ve ayrı yedek/geri yükleme testi kalan işlerdir. Prova sitesinde katalog anahtarları ve mail henüz bağlı değildir; katalog arama ve şifre sıfırlama bu yerel sunucuda tam kontrol edilmiş sayılmaz.

Bu araç canlı sisteme veya deneme sunucusuna bağlanmaz. Yedekteki SQL komutlarını çalıştırmaz; yalnız `COPY` verisini ayrıştırır. Yeni backend migration'larını geçici, bellekte çalışan PostgreSQL uyumlu PGlite veritabanına uygular ve eşlenebilen kayıtları orada dener. İşlem sonunda geçici veritabanı kapanır. Bu aşama tam veri taşıma veya Docker/PostgreSQL geri yükleme testi değildir.

```powershell
node scripts/migration-rehearsal.mjs "C:\Users\fyzoz\Koleksiyonum-Yedekler\YYYY-MM-DD_HHMMSS\veritabani"
```

`data.sql` için yedekteki SHA256 checksum doğrulanır. Sonuç `backups/rehearsal-.../report.json` konumuna yazılır; bu klasör Git tarafından yok sayılır. Raporda tablo sayıları, hata kodları ve incelenmesi gereken alanlar vardır. Ad, e-posta, yorum/not, parola hash'i veya oturum anahtarı rapora yazılmaz. Orijinal yedek değişmez. Ham hata mesajları veri içerebildiği için rapora eklenmez.

## Bu aşamanın sınırları

- Yalnız listelenen alanlar hedefe denenir; eşlenmeyen sütunlar ve tablolar ayrıca raporlanır. Reddedilen satırlar silinmez, yedekte kalır. Bellekte kabul edilen bir alt küme taşınmış sistem sayılmaz.
- Parola hash'leri hedefe kopyalanmaz; prova hesaplarının parolası NULL bırakılır. Bcrypt/scrypt uyumluluğu ve gerçek giriş testi çözülmeden canlı geçiş yapılamaz.
- Eski oturumlar ve e-posta işlem token'ları taşınmaz. Kullanıcılar yeni sisteme yeniden giriş yapmalıdır.
- Tarih/saat yorumlaması provada UTC'dir. Kaynağın zaman dilimi semantiği son aktarımda ayrıca doğrulanmalıdır.
- Bildirim üretim tetikleyicileri yalnız geçici veritabanında kapatılır; geçmiş satırları yüklemek yeni bildirim veya kullanıcı aktivitesi üretmez. Alan doğrulama, benzersizlik ve yabancı anahtar kontrolleri açık kalır.
- Onaylanan eşleme: Bilim Kurgu/Edebiyat/Felsefe/Klasik/Roman/Tarih → kitap; okunacak → bekliyor, okunuyor ve yarım kaldı → devam, okundu → bitti. Başka bilinmeyen değerler tahmin edilmez. Ayrı tür alanı eklenmez. Eşlemeler sadece provadaki kopyaya uygulanır.
- Aktif eski duyurulara provada sayısal kimlik verilir; bütün aktarılan hesaplar için okundu satırı oluşturulur. Eski okundu ilişkileri yeniden kullanılmaz. Silinmiş duyuru yeniden yayınlanmaz; orijinal yedekte kalır. Bu politika yalnız eski duyurular içindir.
- Fotoğraflar, müzik kapakları, çalma listesi üyelikleri/sıralaması, eski bildirimler ve gizlilik metni dahil henüz eşlenmemiş alanlar tam aktarımdan önce tamamlanmalıdır. Sequence sayaçları, içerik eşitliği ve uçtan uca giriş testleri de son provaya aittir.
- Çıktı her zaman `readyForCutover: false` olur. Bu araç hazırlık kontrolüdür; başarılı sayıları eksiksiz taşıma onayı olarak kullanma.

## 30 Kasım 2026 ilk deneme

Kaynak: 6 Kasım 2026 tarihli yedek. Güncel kaynak değildir.

- 13 hesap kimliği ve 13 profil hedef şemada kabul edildi; parola taşıması yapılmadı.
- 855 içerikten 128'i doğrudan kabul edildi, 727'si kategori/durum kısıtlarına takıldı.
- 650 içerikte tür adı kategori yerine duruyor. Durum değerleri arasında `okunuyor`, `okunacak` ve `yarım kaldı` var. Özellikle `yarım kaldı` mevcut üç durumdan birine sessizce dönüştürülmemeli.
- 16 arkadaşlık, 17 yorum ve 3 yorum tepkisi kabul edildi. 66 içerik tepkisinden 5'i, bağlı içerik aktarılmadığı için reddedildi.
- Duyuru kimlikleri ve okundu ilişkileri için eşleme gerekiyor; silinmiş duyuru yeniden yayınlanmamalı.
- 13 parola bcrypt biçiminde; yeni sistem scrypt doğruluyor. Uyumluluk veya onaylanmış şifre yenileme planı gerekiyor.
- 5 profil fotoğrafının gerçek dosyaları ayrıca taşınmalı.

Sonraki çalışma güncel veritabanı ve Storage yedeğiyle devam etmeli. Önce bu uyumsuzluklar giderilip bütün ilişkiler doğrulanmalı; ardından gerçek PostgreSQL üzerinde ayrı veritabanıyla tam prova yapılmalı. Canlı DNS veya Supabase bu hazırlık sırasında değişmez.

## 1 Aralık 2026 güncel yedekle prova

Kaynak: `2026-12-01_115619/veritabani`; `data.sql` checksum doğrulandı. Yukarıdaki onaylanmış eşlemeler uygulandıktan sonra:

| Alan | Kabul edilen / kaynak |
|---|---|
| Hesap kimlikleri ve profiller | 13 / 13 (parolalar hariç) |
| İçerikler | 877 / 877 |
| Arkadaşlıklar | 17 / 17 |
| İçerik tepkileri | 101 / 101 |
| Yorumlar | 28 / 28 |
| Yorum tepkileri | 14 / 14 |
| Aktif duyurular | 9 / 9 |
| Çalma listesi temel bilgisi | 1 / 1 |

9 eski duyuru 13 hesap için okundu işaretlendi (117 ilişki). Silinmiş 1 duyuru yeniden yayınlanmadı. Yeni bildirim veya aktivite üretilmedi. Bu sayılar bellekteki uyumluluk provasına aittir; deneme sunucusuna veya canlıya aktarım yapılmadı.

Kalanlar: parola doğrulama uyumluluğu, profil/listenin kapak dosyaları, çalma listesi üyelikleri, gizlilik metni, eski bildirimler ve günlükler; ardından sıra sayaçları ve PostgreSQL üzerinde tam geri yükleme/uygulama kontrolü. Son rapor `backups/rehearsal-2026-12-01T09-01-55-268Z/report.json` içindedir.

## 2 Aralık 2026 — staging veri aktarımı

- Yerel tam prova PostgreSQL arşivine çıkarıldı; SHA256 doğrulandı ve VPS’e kopyalandı.
- Aktarım önce ayrı `collection_import_check_20261202` veritabanına yüklendi. 13 hesap, 877 içerik, 17 arkadaşlık, 101 tepki, 28 yorum, 14 yorum tepkisi, 5 profil fotoğrafı, 1 çalma listesi/5 parça ve 76 bildirim doğrulandı. Aktif backend imajı 20/20 migration ile kontrol edildi; API sağlık testi `ok` döndü.
- Bu kopya staging’de `collection_dev` olarak etkinleştirildi. Eski staging veritabanı silinmedi; `collection_dev_before_import_20261202` adıyla aynı VPS’te saklanıyor.
- Önceki staging DB yedeği `backups/staging-preimport-20261202T105619Z.dump` yerel gitignore edilmiş `backups/` klasöründe ve VPS’te `/home/ubuntu/db-backups/` altında. Canlı Vercel/Supabase ve DNS değiştirilmedi.
- Sonraki kontrol kullanıcı tarafından `https://test.koleksiyonum.com.tr` adresinde mevcut Supabase hesabı ve aynı şifreyle giriş yapılarak yapılmalı. Bu, staging kontrolüdür; canlı geçiş onayı değildir.
## 3 Aralık 2026 — güncel üretim veritabanı provası

- Kaynak: `Koleksiyonum-Yedekler/2026-12-03_093134/veritabani` ve `storage-2026-12-03T06-35-55-048Z`; Storage manifesti `complete=true`, 2 bucket/9 dosya.
- Yerel PostgreSQL tam provası: `backups/full-2026-12-03T06-39-24-922Z`; veritabanı arşivi `backups/production-import-20261203.dump`.
- VPS’te ayrı `koleksiyonum-production` PostgreSQL volume’u oluşturuldu ve veri yüklendi. Ayrı backend sağlıklı durumda. Kontroller: 13 hesap, 878 içerik, 17 arkadaşlık, 101 tepki, 28 yorum, 14 yorum tepkisi, 5 profil fotoğrafı, 1 çalma listesi/5 parça, 76 bildirim, 117 duyuru-okundu ilişkisi; `feyza` admin.
- Üretim servislerinde host portu yayımlanmıyor. Caddy’ye canlı alan adı kuralı eklenmedi; DNS, Vercel ve Supabase değiştirilmedi. Üretim ortamında şu anda e-posta kapalı ve yerel kayıt kapalı; alan adı açılmadan önce üretim e-posta gönderim politikası tamamlanmalı.
- Eski test DB yedeği ve Supabase kaynak yedekleri silinmedi. Üretim alan adı/Caddy yönlendirmesi, Cloudflare DNS kesimi ve canlı son kontrolleri hâlâ bekliyor.