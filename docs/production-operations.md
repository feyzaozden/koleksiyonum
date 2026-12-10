# Canlı site: yedekleme ve canlıya çıkış

Canlı site (koleksiyonum.com.tr) ve test sitesi (test.koleksiyonum.com.tr) aynı sunucuda,
`/home/ubuntu/koleksiyonum-staging` klasöründe, ayrı veritabanlarıyla çalışır.
Profil fotoğrafları ve kapaklar da veritabanında tutulduğu için veritabanı yedeği hepsini kapsar.

| Komut | Nerede | Ne yapar |
|---|---|---|
| `sudo koleksiyonum-backup manual` | Sunucu | Canlı veritabanını hemen yedekler |
| `sudo koleksiyonum-restore-test` | Sunucu | En yeni yedeği geçici bir veritabanına geri yükleyip tablo/satır sayılarını gösterir. Canlıya dokunmaz |
| `npm run backup:pull` | Bilgisayar | Sunucudaki yeni yedekleri bilgisayara indirir ve doğrular |
| `npm run release` | Bilgisayar | Test sitesindeki sürümü canlıya alır, `master`'ı o sürüme eşitler |

Gece yedeği her gün 03:30'da (İstanbul) kendiliğinden alınır. Sunucuda en yeni 21 yedek tutulur:
`/var/backups/koleksiyonum`.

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
scp -i "$env:USERPROFILE\.ssh\koleksiyonum_ed25519" deploy\production\backup.sh deploy\production\restore-test.sh deploy\production\release.sh deploy\production\install-ops.sh ubuntu@15.235.94.106:~/koleksiyonum-staging/deploy/production/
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

### 3. Sunucu dışı kopya

Bilgisayarda, proje klasöründe:

```powershell
npm run backup:pull
```

Yedekler kullanıcı klasöründeki `Koleksiyonum-Yedekler` klasörüne iner. Başka bir yer istersen
(örneğin harici disk) `KOLEKSIYONUM_BACKUP_DIR` ortam değişkenini o klasöre ayarla.
Yedeklerde e-posta adresleri ve şifre özetleri vardır; herkese açık bir klasöre koyma.

### 4. Şifre dosyasını güvenceye al

`~/koleksiyonum-staging/.env.production.local` kaybolursa veritabanı açılamaz. Sunucuda
`sudo cat ~/koleksiyonum-staging/.env.production.local` ile içeriğini görüp bir şifre yöneticisine
(Bitwarden, 1Password vb.) kaydet. Bu içeriği sohbete, e-postaya veya Git'e koyma.
`.env.staging.local` için de aynısını yap.

## Düzenli işler

- **Haftada bir:** `npm run backup:pull`.
- **Ayda bir:** sunucuda `sudo koleksiyonum-restore-test`.
- **Gece yedeği çalışıyor mu?** Sunucuda: `systemctl list-timers koleksiyonum-backup.timer` ve
  `journalctl -u koleksiyonum-backup --since -2d --no-pager | tail`.

## Canlıya çıkış

1. Değişiklik `staging` dalına push edilir → GitHub Actions testleri çalıştırır ve test sitesine yükler.
2. GitHub → Actions: son çalıştırma yeşil mi? Test sitesinde her şey düzgün mü?
3. Bilgisayarda proje klasöründe: `npm run release` ve onay için `evet`.

Komut sırasıyla: canlı veritabanını yedekler → veritabanı değişikliklerini (migration) uygular →
yeni sürümü başlatır → sağlık kontrolü yapar. Sağlık kontrolü geçmezse önceki sürüme kendiliğinden döner.
Başarılı olursa `master` dalı canlıdaki sürüme eşitlenir. Kural: **master = canlıdaki sürüm.**

Migration'lar otomatik geri alınmaz. Geri dönmek gerekirse `/var/backups/koleksiyonum` içindeki
`...-pre-release.dump` yedeği kullanılır; bunu tek başına yapma, önce sor.

`compose.production.yaml`, Caddyfile ve bu betikler CI tarafından sunucuya kopyalanmaz.
Değişirlerse yukarıdaki 1. adımdaki gibi elle gönderilip `install-ops.sh` yeniden çalıştırılır.
