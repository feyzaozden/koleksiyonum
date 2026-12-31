# Yedek kontrolü: sunucudaki yeni veritabanı yedeklerini bu bilgisayara indirir (sunucu dışı kopya),
# SHA-256 özetini doğrular ve sunucudaki yedekleme düzeninin sağlıklı olup olmadığını kontrol eder:
#   - en yeni yedek 36 saatten eski olmamalı
#   - son gece yedeği ve son geri yükleme provası başarılı olmalı
#   - geri yükleme provası en fazla 8 gün önce yapılmış olmalı
#   - sunucuda en az 5 GB boş yer olmalı
# Bilgisayarda en yeni 60 yedek tutulur; daha eskileri, yeni yedekler sorunsuz indikten sonra silinir.
# Kullanım (proje klasöründe): npm run backup:pull
# Zamanlanmış görev bu betiği -Notify ile çalıştırır: sorun varsa ekranda uyarı penceresi açılır.
# Hedef klasör: KOLEKSIYONUM_BACKUP_DIR ortam değişkeni ya da kullanıcı klasöründe Koleksiyonum-Yedekler
param([switch]$Notify)
$ErrorActionPreference = 'Stop'
$key = Join-Path $env:USERPROFILE '.ssh\koleksiyonum_ed25519'
$server = 'ubuntu@15.235.94.106'
$remoteDir = '/var/backups/koleksiyonum'
$dest = if ($env:KOLEKSIYONUM_BACKUP_DIR) { $env:KOLEKSIYONUM_BACKUP_DIR } else { Join-Path $env:USERPROFILE 'Koleksiyonum-Yedekler' }
$sshOptions = @('-o', 'IdentitiesOnly=yes', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=20', '-i', $key)
New-Item -ItemType Directory -Force $dest | Out-Null
$log = Join-Path $dest 'kontrol.log'
$keep = 60 # sunucudaki sayıdan (21) büyük olmalı; yoksa silinen yedek yeniden iner

# Runs a native command without PowerShell 5.1 turning its stderr into a terminating error.
function Invoke-Quiet([scriptblock]$command) {
  $ErrorActionPreference = 'Continue'
  & $command 2>$null
}

function Write-Log([string]$text) {
  $line = "$(Get-Date -Format 'yyyy-MM-dd HH:mm') $text"
  Add-Content -Path $log -Value $line -Encoding UTF8
  Write-Host $text
}

function Show-Problem([string[]]$problems) {
  $text = "Koleksiyonum yedek kontrolünde sorun var:`n`n- " + ($problems -join "`n- ") + "`n`nAyrıntı: $log"
  if ($Notify) {
    Add-Type -AssemblyName System.Windows.Forms
    [void][System.Windows.Forms.MessageBox]::Show($text, 'Koleksiyonum yedek kontrolü', 'OK', 'Warning')
  }
}

$problems = @()
try {
  if (-not (Test-Path $key)) { throw "SSH anahtarı bulunamadı: $key" }

  $names = Invoke-Quiet { ssh @sshOptions $server "ls -1 $remoteDir" }
  if ($LASTEXITCODE -ne 0) { throw 'Sunucuya bağlanılamadı (SSH). İnternet bağlantısını ve ssh-agent kurulumunu kontrol et.' }
  $dumps = @($names | Where-Object { $_ -cmatch '^production-[0-9]{8}-[0-9]{6}-[a-z-]+\.dump$' })
  if ($dumps.Count -eq 0) { throw 'Sunucuda hiç yedek yok.' }

  $new = 0
  foreach ($name in $dumps) {
    $local = Join-Path $dest $name
    if (Test-Path $local) { continue }
    Invoke-Quiet { scp -q @sshOptions "${server}:$remoteDir/$name" "$local.partial" }
    if ($LASTEXITCODE -ne 0) { throw "$name indirilemedi." }
    Invoke-Quiet { scp -q @sshOptions "${server}:$remoteDir/$name.sha256" "$local.sha256" }
    if ($LASTEXITCODE -ne 0) { throw "$name.sha256 indirilemedi." }
    $expected = ((Get-Content "$local.sha256" -Raw).Trim() -split '\s+')[0]
    $actual = (Get-FileHash "$local.partial" -Algorithm SHA256).Hash.ToLower()
    if ($expected -ne $actual) { Remove-Item "$local.partial"; throw "$name bozuk indi (özet tutmuyor)." }
    Move-Item "$local.partial" $local
    $new++
  }
  Write-Log "İndirildi: $new yeni yedek. Klasör: $dest"

  # Yalnızca bu betiğin indirdiği adlara dokunur; addaki tarih sıralamayı belirler.
  $old = @(Get-ChildItem -LiteralPath $dest -File | Where-Object { $_.Name -cmatch '^production-[0-9]{8}-[0-9]{6}-[a-z-]+\.dump$' } | Sort-Object Name -Descending | Select-Object -Skip $keep)
  foreach ($file in $old) {
    Remove-Item -LiteralPath $file.FullName
    if (Test-Path -LiteralPath "$($file.FullName).sha256") { Remove-Item -LiteralPath "$($file.FullName).sha256" }
  }
  if ($old.Count -gt 0) { Write-Log "Bilgisayardan silindi: $($old.Count) eski yedek (en yeni $keep tutulur)." }

  $status = @{}
  Invoke-Quiet { ssh @sshOptions $server 'koleksiyonum-ops-status' } | ForEach-Object {
    if ($_ -cmatch '^([A-Z_]+)=(.*)$') { $status[$Matches[1]] = $Matches[2] }
  }
  if ($status.Count -eq 0) { throw 'Sunucudan durum bilgisi alınamadı (koleksiyonum-ops-status kurulu mu?).' }

  $age = [int]$status['LATEST_BACKUP_AGE_HOURS']
  if ($age -lt 0 -or $age -gt 36) { $problems += "En yeni yedek $age saat önce alınmış (gece yedeği çalışmıyor olabilir)." }
  if ($status['BACKUP_RESULT'] -ne 'success') { $problems += "Son gece yedeği başarısız: $($status['BACKUP_RESULT'])." }
  if ($status['RESTORE_TEST_RESULT'] -ne 'success') { $problems += "Son geri yükleme provası başarısız: $($status['RESTORE_TEST_RESULT'])." }
  $restoreDays = $status['RESTORE_TEST_LAST_DAYS']
  if ($restoreDays -ne 'never' -and [int]$restoreDays -gt 8) { $problems += "Geri yükleme provası $restoreDays gündür yapılmadı." }
  if ([int]$status['DISK_FREE_GB'] -lt 5) { $problems += "Sunucuda yalnızca $($status['DISK_FREE_GB']) GB boş yer kaldı." }

  $restoreText = if ($restoreDays -eq 'never') { 'henüz çalışmadı' } else { "$restoreDays gün önce, $($status['RESTORE_TEST_RESULT'])" }
  Write-Log "Sunucu: en yeni yedek $($status['LATEST_BACKUP']) ($age saat önce), $($status['BACKUP_COUNT']) yedek, geri yükleme provası $restoreText, $($status['DISK_FREE_GB']) GB boş."
} catch {
  $problems += $_.Exception.Message
}

if ($problems.Count -gt 0) {
  foreach ($p in $problems) { Write-Log "SORUN: $p" }
  Show-Problem $problems
  exit 1
}
Write-Log 'Her şey yolunda.'
