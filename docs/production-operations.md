# Canlı site: yedekleme ve canlıya çıkış

Canlı site (koleksiyonum.com.tr) ve test sitesi (test.koleksiyonum.com.tr) aynı sunucuda,
`/home/ubuntu/koleksiyonum-staging` klasöründe, ayrı veritabanlarıyla çalışır.
Profil fotoğrafları ve kapaklar da veritabanında tutulduğu için veritabanı yedeği hepsini kapsar.

| Komut | Nerede | Ne yapar |
|---|---|---|
| `sudo koleksiyonum-backup manual` | Sunucu | Canlı veritabanını hemen yedekler |
| `sudo koleksiyonum-restore-test` | Sunucu | En yeni yedeği geçici bir veritabanına geri yükleyip tablo/satır sayılarını gösterir. Canlıya dokunmaz |
| `npm run backup:pull` | Bilgisayar | Yeni yedekleri bilgisayara indirir, doğrular ve sunucudaki yedek düzenini kontrol eder |
| `npm run backup:schedule` | Bilgisayar | Bir önceki komutu her gün 20:00'de kendiliğinden çalışacak şekilde kurar |
| `npm run release` | Bilgisayar | Test sitesindeki sürümü canlıya alır, `master`'ı o sürüme eşitler |

Otomatik çalışanlar:

- **Sunucu, her gece 03:30:** canlı veritabanı yedeklenir. Sunucuda en yeni 21 yedek tutulur (`/var/backups/koleksiyonum`).
- **Sunucu, her pazar 04:30:** en yeni yedek geçici bir veritabanına geri yüklenerek denenir.
- **Sunucu, her gece 05:00:** eski site sürümleri silinir (`koleksiyonum-cleanup`). Canlıdaki, testteki, geri dönüş için saklanan ve en yeni 5 sürüm kalır. Veritabanına ve yedeklere dokunmaz.
- **Bilgisayar, her gün 20:00** (o saatte kapalıysa açıldığında): yeni yedekler indirilir; yedek 36 saatten eskiyse,
  bir yedek veya prova başarısızsa ya da sunucuda yer azaldıysa ekranda uyarı penceresi açılır.
  Bilgisayarda en yeni 60 yedek tutulur. Sorun yoksa hiçbir şey görünmez. Geçmiş: yedek klasöründeki `kontrol.log`.

## İlk kurulum (bir kez)

### 0. Sunucuyu kontrol et (hiçbir şeyi değiştirmez)

Sunucuya bağlan (bilgisayarda PowerShell):

```powershell
ssh -i "$env:USERPROFILE\.ssh\koleksiyonum_ed25519" ubuntu@15.235.94.106
```

Sunucu terminalinde:

```bash
sudo docker ps --format '{{.Names}}\t{{.Status}}'
ls -a ~/koleksiyonum-staging
grep -n '^koleksiyonum.com.tr {' ~/koleksiyonum-staging/deploy/staging/Caddyfile
```

Beklenen: listede `koleksiyonum-production-db-1` ve `koleksiyonum-production-backend-1` var;
klasörde `compose.production.yaml`, `.env.production.local` ve `.deployed-image` var.
Farklıysa devam etme; çıktıyı (şifre içermez) Claude'a göster.

### 1. Betikleri sunucuya gönder ve kur

Bilgisayarda, proje klasöründe PowerShell:

```powershell
scp -i "$env:USERPROFILE\.ssh\koleksiyonum_ed25519" deploy\production\backup.sh deploy\production\restore-test.sh deploy\production\release.sh deploy\production\ops-status.sh deploy\production\cleanup.sh deploy\production\install-ops.sh ubuntu@15.235.94.106:~/koleksiyonum-staging/deploy/production/
```

Sunucu terminalinde:

```bash
sudo bash ~/koleksiyonum-staging/deploy/production/install-ops.sh
```

Uygulamayı yeniden başlatmaz, veritabanını değiştirmez. Sonunda bir sonraki gece yedeğinin zamanını gösterir.

### 2. İlk yedek ve geri yükleme provası

Sunucu terminalinde:

```bash
sudo koleksiyonum-backup manual
sudo koleksiyonum-restore-test
```

İkinci komut tablo adlarını ve satır sayılarını listeler; sonunda `Restore test passed` yazmalı.

### 3. Sunucu dışı kopya ve günlük otomatik kontrol

Bilgisayarda, proje klasöründe:

```powershell
npm run backup:schedule
```

Zamanlanmış görev şifre soramaz. Komut sunucuya şifresiz bağlanamazsa, anahtarı bir kez
Windows'un anahtar yöneticisine (ssh-agent) yüklemen için gereken iki komutu ekrana yazar.

Yedekler kullanıcı klasöründeki `Koleksiyonum-Yedekler` klasörüne iner. Başka bir yer istersen
(örneğin harici disk) `KOLEKSIYONUM_BACKUP_DIR` ortam değişkenini o klasöre ayarla.
Yedeklerde e-posta adresleri ve şifre özetleri vardır; herkese açık bir klasöre koyma.

### 4. Veritabanı şifrelerini güvenceye al

Sunucuda `~/koleksiyonum-staging/.env.production.local` adlı küçük bir dosya var. İçinde canlı
veritabanının şifreleri ve e-posta/TMDB/YouTube anahtarları yazılı. Yedekler bu dosyayı içermez.
Sunucu bozulursa yedeği yeni bir sunucuya yükleyebilmek için bu şifreler gerekir.

1. Sunucu terminalinde: `sudo cat ~/koleksiyonum-staging/.env.production.local`
2. Ekrana gelen satırları kopyala ve bir şifre yöneticisinde (Bitwarden, 1Password, Apple/Google
   Parolalar vb.) "Koleksiyonum canlı sunucu" adlı güvenli bir nota yapıştır.
3. Aynısını `.env.staging.local` için yap (test sitesi).

Bu içeriği sohbete, e-postaya, Git'e veya düz bir metin dosyasına koyma.

## Düzenli işler

Elle yapman gereken düzenli bir iş yok. Uyarı penceresi açılırsa ne yazdığını Claude'a göster.
Elle bakmak istersen sunucuda: `koleksiyonum-ops-status`.

## Canlıya çıkış

1. Değişiklik `staging` dalına push edilir. GitHub Actions testleri çalıştırır ve test sitesine yükler.
2. GitHub → Actions: son çalıştırma yeşil mi? Test sitesinde her şey düzgün mü?
3. VS Code'da Terminal → New Terminal aç (proje klasöründe açılır), `npm run release` yaz, Enter'a bas.
   "Canlıya çıkılsın mı?" sorusuna `evet` yazıp Enter'a bas.

Komut kendiliğinden şunları yapar:

1. Canlı veritabanının yedeğini alır (`...-pre-release.dump`).
2. Yeni sürüm veritabanında yeni bir tablo/sütun gerektiriyorsa ekler (migration).
3. Yeni sürümü başlatır ve çalışıp çalışmadığını kontrol eder. Çalışmıyorsa eski sürüme kendiliğinden döner.
4. Başarılıysa `master` dalını canlıdaki sürüme eşitler. Kural: **master = canlıdaki sürüm.**

2. adımda yapılan veritabanı eklemeleri kendiliğinden geri alınmaz. Böyle bir geri dönüş gerekirse
1. adımdaki yedek kullanılır; bunu tek başına yapma, önce sor.

Sunucu ayar dosyaları (`compose.production.yaml`, Caddyfile) ve bu klasördeki betikler GitHub
tarafından sunucuya kopyalanmaz. Değiştiklerinde ilk kurulumdaki 1. adım tekrarlanır.
