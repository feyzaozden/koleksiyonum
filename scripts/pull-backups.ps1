# Sunucudaki veritabanı yedeklerini bu bilgisayara indirir (sunucu dışı kopya).
# Yalnızca henüz inmemiş dosyaları indirir ve SHA-256 özetini doğrular.
# Kullanım (proje klasöründe): npm run backup:pull
# Hedef klasör: KOLEKSIYONUM_BACKUP_DIR ortam değişkeni ya da kullanıcı klasöründe Koleksiyonum-Yedekler
$ErrorActionPreference = 'Stop'
$key = Join-Path $env:USERPROFILE '.ssh\koleksiyonum_ed25519'
$server = 'ubuntu@15.235.94.106'
$remoteDir = '/var/backups/koleksiyonum'
$dest = if ($env:KOLEKSIYONUM_BACKUP_DIR) { $env:KOLEKSIYONUM_BACKUP_DIR } else { Join-Path $env:USERPROFILE 'Koleksiyonum-Yedekler' }

if (-not (Test-Path $key)) { throw "SSH anahtarı bulunamadı: $key" }
New-Item -ItemType Directory -Force $dest | Out-Null

$names = ssh -o IdentitiesOnly=yes -i $key $server "ls -1 $remoteDir"
if ($LASTEXITCODE -ne 0) { throw 'Sunucudaki yedek listesi alınamadı.' }
$dumps = @($names | Where-Object { $_ -match '^production-[0-9]{8}-[0-9]{6}-[a-z-]+\.dump$' })
if ($dumps.Count -eq 0) { throw 'Sunucuda yedek yok. Kurulum yapıldı mı? (docs/production-operations.md)' }

$new = 0
foreach ($name in $dumps) {
  $local = Join-Path $dest $name
  if (Test-Path $local) { continue }
  scp -q -o IdentitiesOnly=yes -i $key "${server}:$remoteDir/$name" "$local.partial"
  if ($LASTEXITCODE -ne 0) { throw "$name indirilemedi." }
  scp -q -o IdentitiesOnly=yes -i $key "${server}:$remoteDir/$name.sha256" "$local.sha256"
  if ($LASTEXITCODE -ne 0) { throw "$name.sha256 indirilemedi." }
  $expected = ((Get-Content "$local.sha256" -Raw).Trim() -split '\s+')[0]
  $actual = (Get-FileHash "$local.partial" -Algorithm SHA256).Hash.ToLower()
  if ($expected -ne $actual) { Remove-Item "$local.partial"; throw "$name bozuk indi (özet tutmuyor)." }
  Move-Item "$local.partial" $local
  $new++
  Write-Host "İndirildi: $name"
}
$latest = $dumps | Sort-Object | Select-Object -Last 1
Write-Host "Tamam: $new yeni yedek. En yeni yedek: $latest"
Write-Host "Klasör: $dest"
