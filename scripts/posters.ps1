# Afişi olmayan film ve dizilere TMDB'den afiş ekler.
# Kullanım (proje klasöründe):  npm run posters          -> canlı site
#                               npm run posters -- test  -> test sitesi
# Önce liste gösterilir; "evet" yazmadan hiçbir kayıt değişmez. Yalnızca afiş alanı doldurulur.
param([ValidateSet('canli', 'test')][string]$Hedef = 'canli')
$ErrorActionPreference = 'Stop'
$key = Join-Path $env:USERPROFILE '.ssh\koleksiyonum_ed25519'
$server = 'ubuntu@15.235.94.106'
if (-not (Test-Path $key)) { throw "SSH anahtarı bulunamadı: $key" }

# Sunucuda çalışacak kısa betik. Veritabanı yönetici şifresi sunucudaki ayar dosyasından okunur, ekrana yazılmaz.
$remote = @'
#!/bin/bash
set -euo pipefail
cd /home/ubuntu/koleksiyonum-staging
if [[ $1 == canli ]]; then
  container=koleksiyonum-production-backend-1; envfile=.env.production.local; var=PROD_DB_ADMIN_PASSWORD
else
  container=koleksiyonum-staging-backend-1; envfile=.env.staging.local; var=STAGING_DB_ADMIN_PASSWORD
fi
pw=$(grep -m1 "^${var}=" "$envfile" | cut -d= -f2- || true)
pw=${pw%\"}; pw=${pw#\"}; pw=${pw%\'}; pw=${pw#\'}
[[ -n $pw ]] || { echo 'Veritabanı yönetici şifresi bulunamadı; işlem yapılmadı.'; exit 1; }
docker exec "$container" test -f src/backfill-posters.js || { echo 'Bu sitede afiş aracı henüz yok. Önce güncel sürümü yayına al.'; exit 1; }
PGPASSWORD="$pw" docker exec -it -e PGUSER=collection_admin -e PGPASSWORD "$container" node src/backfill-posters.js
'@
$encoded = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes(($remote -replace "`r`n", "`n")))

Write-Host ''
Write-Host ("Hedef: " + $(if ($Hedef -eq 'canli') { 'canlı site (koleksiyonum.com.tr)' } else { 'test sitesi' }))
Write-Host 'Önce afişi bulunan ve bulunamayan içerikler listelenecek, sonra onayın sorulacak.'
Write-Host ''
$file = '/tmp/koleksiyonum-posters.sh'
ssh -t -o IdentitiesOnly=yes -i $key $server "echo $encoded | base64 -d > $file && sudo bash $file $Hedef; code=`$?; rm -f $file; exit `$code"
if ($LASTEXITCODE -ne 0) { throw "Afiş aracı tamamlanmadı (çıkış kodu $LASTEXITCODE)." }
