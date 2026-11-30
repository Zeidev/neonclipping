#Requires -Version 5.1
<#
NeonClipping: copy the code in this folder into the copy installed on this PC
(%LOCALAPPDATA%\NeonClipping\app) and start the app again. Your data (data\), the Python
environment (.venv) and the version stamp (.neon_version) are left alone; everything the
installer copied is refreshed. Same skips as install.ps1 -SourceDir, so the result is what a
fresh install from this folder would give you.

  powershell -NoProfile -ExecutionPolicy Bypass -File .\guncelle.ps1
  .\guncelle.ps1 -NoRestart     copy only, do not start the app
  .\guncelle.ps1 -NoPause       do not wait for Enter at the end
#>
param(
    [string]$RepoDir = $PSScriptRoot,
    [string]$InstallDir = (Join-Path $env:LOCALAPPDATA 'NeonClipping'),
    [switch]$NoRestart,
    [switch]$NoPause
)
$ErrorActionPreference = 'Stop'
try { chcp 65001 | Out-Null; [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false } catch {}

function Say($m)  { Write-Host "  $m" }
function Warn($m) { Write-Host "  ! $m" -ForegroundColor Yellow }
function Ok($m)   { Write-Host "  + $m" -ForegroundColor Green }
function Step($m) { Write-Host ""; Write-Host "  $m" -ForegroundColor Cyan }
function Fail($m) {
    Write-Host ""
    Write-Host "  HATA: $m" -ForegroundColor Red
    if (-not $NoPause) { Read-Host '  Kapatmak için Enter' | Out-Null }
    exit 1
}

$app      = Join-Path $InstallDir 'app'
$venvPy   = Join-Path $app '.venv\Scripts\python.exe'
$startBat = Join-Path $InstallDir 'Start-NeonClipping.bat'
$skip     = @('.venv', 'venv', 'data', '__pycache__', '.git')

Write-Host ''
Write-Host '  NeonClipping: yerel kod -> kurulu sürüm' -ForegroundColor Cyan
Say "Kaynak:   $RepoDir"
Say "Hedef:    $app"

Step '1. Kontrol'
if (-not (Test-Path (Join-Path $RepoDir 'app.py'))) {
    Fail "Kaynak klasörde app.py yok ($RepoDir). Bu dosyayı repo klasörünün içinden çalıştır."
}
if (-not (Test-Path (Join-Path $app 'app.py'))) {
    Fail ("Kurulu sürüm yok: $app\app.py bulunamadı. Önce bir kez kur: " +
          "powershell -NoProfile -ExecutionPolicy Bypass -File `"$RepoDir\install.ps1`" -SourceDir `"$RepoDir`"")
}

Step '2. Çalışan uygulama'
$running = @()
try { $running = @(Get-CimInstance Win32_Process -Filter "Name='python.exe'" -ErrorAction Stop | Where-Object { $_.CommandLine -and $_.CommandLine -like "*$app*" }) } catch {}
if ($running.Count) {
    foreach ($p in $running) {
        try { Stop-Process -Id $p.ProcessId -Force -ErrorAction Stop } catch { Warn "Süreç durdurulamadı ($($p.ProcessId)): $($_.Exception.Message)" }
    }
    Start-Sleep -Milliseconds 800
    Ok "Çalışan uygulama kapatıldı ($($running.Count) süreç)."
} else {
    Say 'Uygulama açık değil.'
}

Step '3. Dosyalar kopyalanıyor'
$reqSrc = Join-Path $RepoDir 'requirements.txt'
$reqDst = Join-Path $app 'requirements.txt'
$oldReq = if (Test-Path $reqDst) { (Get-FileHash $reqDst -Algorithm SHA256).Hash } else { '' }
$copied = 0
Get-ChildItem $RepoDir -Force | Where-Object { $_.Name -notin $skip } | ForEach-Object {
    Copy-Item $_.FullName $app -Recurse -Force
    $copied++
}
Ok "$copied öğe kopyalandı (data, .venv, .git hariç)."

Step '4. Paketler'
if (Test-Path $venvPy) {
    $newReq = if (Test-Path $reqSrc) { (Get-FileHash $reqSrc -Algorithm SHA256).Hash } else { '' }
    if ($newReq -and $newReq -ne $oldReq) {
        Say 'requirements.txt değişti; paketler kuruluyor (1-3 dakika)...'
        & $venvPy -m pip install -r $reqDst --quiet
        if ($LASTEXITCODE -eq 0) { Ok 'Paketler hazır.' } else { Warn 'pip başarısız oldu; yukarıdaki hataya bak.' }
    } else {
        Say 'requirements.txt aynı; paket kurulmadı.'
    }
} else {
    Warn "Python ortamı yok ($venvPy). Kurulum dosyasını çalıştırırsan oluşur."
}

Step '5. Sürüm damgası'
if (Test-Path (Join-Path $app '.neon_version')) {
    Say 'Sayfadaki Güncelle düğmesi GitHub main sürümünü indirir ve bu yerel kodu ezer; yerel kodu korumak istiyorsan o düğmeye basma.'
} else {
    Say '.neon_version yok; sayfa güncel sürümü bilmiyor olabilir.'
}

Step '6. Başlatma'
if ($NoRestart) {
    Say "Başlatılmadı (-NoRestart). Elle başlatmak için: $startBat"
} elseif (Test-Path $startBat) {
    Start-Process -FilePath $startBat -WindowStyle Minimized
    Ok 'Uygulama başlatıldı; tarayıcı birkaç saniye içinde açılır.'
} elseif (Test-Path $venvPy) {
    Start-Process -FilePath $venvPy -ArgumentList 'app.py' -WorkingDirectory $app
    Ok 'Uygulama başlatıldı. Adres: http://127.0.0.1:8770'
} else {
    Warn "Başlatma dosyası da Python ortamı da yok; kurulumu bir kez çalıştır."
}

Write-Host ''
if (-not $NoPause) { Read-Host '  Bitti. Kapatmak için Enter' | Out-Null }