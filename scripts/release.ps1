# Canlıya çıkış: test sitesinde çalışan sürümü koleksiyonum.com.tr'ye alır,
# ardından master dalını o sürüme eşitler (master = canlıdaki sürüm).
# Kullanım (proje klasöründe): npm run release
$ErrorActionPreference = 'Stop'
$key = Join-Path $env:USERPROFILE '.ssh\koleksiyonum_ed25519'
$server = 'ubuntu@15.235.94.106'

if (-not (Test-Path $key)) { throw "SSH anahtarı bulunamadı: $key" }

git fetch --quiet origin
if ($LASTEXITCODE -ne 0) { throw 'git fetch başarısız oldu.' }

Write-Host ''
Write-Host 'Bu komut test sitesinde (test.koleksiyonum.com.tr) çalışan sürümü canlıya alır.'
Write-Host 'Önce şunları kontrol et:'
Write-Host '  1. GitHub > Actions: son staging çalıştırması yeşil mi?'
Write-Host '  2. Test sitesinde değişiklik düzgün görünüyor mu?'
Write-Host ''
$answer = Read-Host 'Canlıya çıkılsın mı? (evet / hayır)'
if ($answer -ne 'evet') { Write-Host 'Vazgeçildi.'; exit 0 }

$output = @()
ssh -t -o IdentitiesOnly=yes -i $key $server 'sudo /usr/local/sbin/koleksiyonum-release' | Tee-Object -Variable output
$code = $LASTEXITCODE
$line = $output | Where-Object { $_ -cmatch '^RELEASED_SHA=([0-9a-f]{40})' } | Select-Object -Last 1
if ($code -ne 0 -or -not $line) { throw "Canlıya çıkış tamamlanmadı (çıkış kodu $code). master değiştirilmedi." }
$sha = ([regex]::Match($line, '[0-9a-f]{40}')).Value

git push origin "${sha}:refs/heads/master"
if ($LASTEXITCODE -ne 0) { throw "Canlıya çıkıldı ama master güncellenemedi. Sürüm: $sha" }
Write-Host ''
Write-Host "Tamam: canlı site ve master artık $($sha.Substring(0,7)) sürümünde."
