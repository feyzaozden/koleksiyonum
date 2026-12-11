# Yedek kontrolünü Windows Görev Zamanlayıcı'ya ekler: her gün 20:00'de (bilgisayar o saatte
# kapalıysa açıldığında) scripts/pull-backups.ps1 -Notify çalışır. Sorun yoksa sessizdir;
# sorun varsa uyarı penceresi açılır.
# Kullanım (proje klasöründe): npm run backup:schedule
$ErrorActionPreference = 'Stop'
$key = Join-Path $env:USERPROFILE '.ssh\koleksiyonum_ed25519'
$server = 'ubuntu@15.235.94.106'
$script = (Resolve-Path (Join-Path $PSScriptRoot 'pull-backups.ps1')).Path

# Zamanlanmış görev şifre soramaz: anahtar ssh-agent'a yüklenmiş olmalı.
# PowerShell 5.1 turns redirected stderr of a native command into an error; ignore it here.
& { $ErrorActionPreference = 'Continue'; ssh -o IdentitiesOnly=yes -o BatchMode=yes -o ConnectTimeout=20 -i $key $server 'true' 2>$null }
if ($LASTEXITCODE -ne 0) {
  Write-Host 'Sunucuya şifresiz bağlanılamadı. Anahtarı bir kez ssh-agent''a yükle:'
  Write-Host '  1. PowerShell''i "Yönetici olarak çalıştır" ile aç ve şunu yaz:'
  Write-Host '     Get-Service ssh-agent | Set-Service -StartupType Automatic; Start-Service ssh-agent'
  Write-Host '  2. Normal PowerShell''de şunu yaz (anahtarın şifresini bir kez sorar):'
  Write-Host "     ssh-add `"$key`""
  Write-Host '  3. Sonra bu komutu yeniden çalıştır: npm run backup:schedule'
  exit 1
}

$action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$script`" -Notify"
$trigger = New-ScheduledTaskTrigger -Daily -At '20:00'
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Hours 1) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
Register-ScheduledTask -TaskName 'Koleksiyonum yedek kontrolü' -Action $action -Trigger $trigger -Settings $settings -Description 'Sunucudaki yedekleri indirir ve kontrol eder. Sorun varsa uyarı gösterir.' -Force | Out-Null

Write-Host 'Kuruldu: "Koleksiyonum yedek kontrolü" her gün 20:00''de çalışacak.'
Write-Host 'Şimdi bir kez deniyorum...'
& $script
