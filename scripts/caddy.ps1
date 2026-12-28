# Sunucudaki Caddy ayarını (deploy/production/Caddyfile) günceller. Sitenin sürümünü veya verileri değiştirmez.
# Kullanım (proje klasöründe): npm run caddy
$ErrorActionPreference = 'Stop'
$key = Join-Path $env:USERPROFILE '.ssh\koleksiyonum_ed25519'
$server = 'ubuntu@15.235.94.106'
$root = Split-Path $PSScriptRoot -Parent
if (-not (Test-Path $key)) { throw "SSH anahtarı bulunamadı: $key" }

Write-Host ''
Write-Host 'Bu komut sunucunun dosya saklama (hız) ayarını günceller. Sorun çıkarsa eski ayara kendiliğinden döner.'
$answer = Read-Host 'Devam edilsin mi? (evet / hayır)'
if ($answer -ne 'evet') { Write-Host 'Vazgeçildi.'; exit 0 }

Push-Location $root
try {
  scp -o IdentitiesOnly=yes -i $key deploy/production/Caddyfile deploy/production/update-caddy.sh "${server}:/tmp/"
  if ($LASTEXITCODE -ne 0) { throw 'Dosyalar sunucuya kopyalanamadı.' }
  $output = @()
  ssh -t -o IdentitiesOnly=yes -i $key $server 'sed -i s/\\r$// /tmp/Caddyfile /tmp/update-caddy.sh && bash /tmp/update-caddy.sh /tmp/Caddyfile; code=$?; rm -f /tmp/Caddyfile /tmp/update-caddy.sh; exit $code' | Tee-Object -Variable output
  if ($LASTEXITCODE -ne 0 -or -not ($output -match 'CADDY_OK')) { throw 'Ayar güncellenemedi. Site eski ayarla çalışmaya devam ediyor.' }
} finally { Pop-Location }
Write-Host ''
Write-Host 'Tamam: sunucu ayarı güncel.'
