@echo off
chcp 65001 >nul
setlocal EnableExtensions
title NeonClipping Kurulum
echo.
echo   NeonClipping kurulumu başlıyor (internet gerekir)...
echo   Bu dosya yalnızca install.ps1 dosyasını çalıştırır. Okumak için Not Defteri ile aç.
echo.

where powershell >nul 2>nul
if errorlevel 1 goto :nopshell

set "F=%~dp0install.ps1"
if exist "%F%" goto :local

set "U=https://raw.githubusercontent.com/iamajmeena/neonclipping/main/install.ps1"
set "F=%TEMP%\neonclipping-install.ps1"
echo   Klasörde install.ps1 yok. GitHub'dan indiriliyor:
echo     %U%
powershell -NoProfile -ExecutionPolicy Bypass -Command "try { [Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12; Invoke-WebRequest -UseBasicParsing '%U%' -OutFile '%F%' } catch { Write-Host ('İndirme başarısız: ' + $_.Exception.Message); exit 1 }"
if errorlevel 1 goto :failedownload
goto :run

:local
echo   Klasördeki install.ps1 kullanılıyor:
echo     %F%
forfiles /P "%~dp0." /M "install.ps1" /D -30 >nul 2>nul
if not errorlevel 1 echo   Not: bu install.ps1 dosyası 30 günden eski. Daha yeni bir sürüm çıkmış olabilir; istersen GitHub'dan güncelini indirip bu dosyanın yanına koy.

:run
powershell -NoProfile -ExecutionPolicy Bypass -File "%F%"
if errorlevel 1 goto :failedinstall
goto :done

:nopshell
echo.
echo   Bu bilgisayarda PowerShell bulunamadı; kurulum onu kullanıyor.
echo   Windows 10 ve 11'de PowerShell hazırdır. Kapalıysa Başlat menüsünden Windows PowerShell'i açıp şunu çalıştır:
echo     powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1"
echo   install.ps1 klasörde yoksa bu adresten indir: github.com/iamajmeena/neonclipping
goto :end

:failedownload
echo.
echo   Kurulum dosyası install.ps1 indirilemedi.
echo     1. İnternet bağlantısını kontrol et; VPN açıksa kapat ve tekrar dene.
echo     2. Bu dosyayı indirdiğin klasöre install.ps1 dosyasını da koy: klasörde varsa indirme hiç denenmez.
echo     3. Yine olmazsa github.com/iamajmeena/neonclipping adresinden install.ps1 dosyasını indirip bunun yanına koy.
goto :end

:failedinstall
echo.
echo   Kurulum tamamlanamadı. Ayrıntı şu günlük dosyasında:
echo     %LOCALAPPDATA%\NeonClipping\install.log
echo   Günlüğü ve ekrandaki hatayı bir yapay zekâ ajanına (Claude / ChatGPT) göster ya da GitHub'da konu aç:
echo     github.com/iamajmeena/neonclipping/issues
echo   Sık çözüm: bilgisayarı yeniden başlatıp bu dosyayı tekrar çalıştır.
goto :end

:done
echo.
echo   Kurulum bitti.

:end
echo.
pause
endlocal
