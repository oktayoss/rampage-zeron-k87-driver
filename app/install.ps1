# Zeron Control'ü kullanıcının program klasörüne kurar; masaüstü ve Başlat menüsü kısayolu ekler.
# Kullanım: exe'nin bulunduğu klasörde (ya da app klasöründe)  powershell -ExecutionPolicy Bypass -File install.ps1
# Yönetici izni gerekmez. Kaldırmak için: install.ps1 -Uninstall

param([switch]$Uninstall)
$ErrorActionPreference = 'Stop'

$name    = 'Zeron Control'
$target  = Join-Path $env:LOCALAPPDATA 'Programs\ZeronControl'
$exe     = Join-Path $target 'ZeronControl.exe'
$desktop = Join-Path ([Environment]::GetFolderPath('Desktop')) "$name.lnk"
$start   = Join-Path ([Environment]::GetFolderPath('Programs')) "$name.lnk"
$runKey  = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'

# Çalışıyorsa kapat (dosyalar kilitli olmasın)
Get-Process ZeronControl -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Milliseconds 700

if ($Uninstall) {
    Remove-Item $desktop, $start -ErrorAction SilentlyContinue
    Remove-ItemProperty $runKey -Name ZeronControl -ErrorAction SilentlyContinue
    Remove-Item $target -Recurse -Force -ErrorAction SilentlyContinue
    Write-Host "$name kaldırıldı. (Ayarlar %APPDATA%\ZeronControl içinde duruyor.)"
    return
}

# Kaynak: betiğin yanındaki exe, yoksa build klasörü
$src = $PSScriptRoot
if (-not (Test-Path (Join-Path $src 'ZeronControl.exe'))) { $src = Join-Path $PSScriptRoot 'build' }
if (-not (Test-Path (Join-Path $src 'ZeronControl.exe'))) { throw "ZeronControl.exe bulunamadı. Önce build.bat ile derleyin." }

New-Item -ItemType Directory -Force $target | Out-Null
Copy-Item (Join-Path $src 'ZeronControl.exe') $target -Force
if (Test-Path (Join-Path $target 'ui')) { Remove-Item (Join-Path $target 'ui') -Recurse -Force }
Copy-Item (Join-Path $src 'ui') $target -Recurse -Force

$shell = New-Object -ComObject WScript.Shell
foreach ($lnk in @($desktop, $start)) {
    $s = $shell.CreateShortcut($lnk)
    $s.TargetPath = $exe
    $s.WorkingDirectory = $target
    $s.IconLocation = "$exe,0"
    $s.Description = 'Rampage K87 Zeron klavye kontrol uygulaması'
    $s.Save()
}

# "Windows ile başlat" açıksa yeni konuma yönlendir
if (Get-ItemProperty $runKey -Name ZeronControl -ErrorAction SilentlyContinue) {
    Set-ItemProperty $runKey -Name ZeronControl -Value "`"$exe`" --minimized"
}

Write-Host "$name kuruldu: $target"
Write-Host "Masaüstü ve Başlat menüsü kısayolları eklendi."
Start-Process $exe
