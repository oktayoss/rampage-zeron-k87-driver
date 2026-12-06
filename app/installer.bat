@echo off
rem Uygulamayı derler ve kurulum programını (build\ZeronControlSetup-<sürüm>.exe) üretir.
rem Gerekli: Inno Setup 6  (winget install JRSoftware.InnoSetup)
setlocal
set ROOT=%~dp0
call "%ROOT%build.bat" || exit /b 1

set ISCC=
for %%p in ("%LOCALAPPDATA%\Programs\Inno Setup 6\ISCC.exe" "%ProgramFiles(x86)%\Inno Setup 6\ISCC.exe" "%ProgramFiles%\Inno Setup 6\ISCC.exe") do if exist %%p set ISCC=%%p
if not defined ISCC (
  echo Inno Setup 6 bulunamadi. Kurmak icin: winget install JRSoftware.InnoSetup
  exit /b 1
)
%ISCC% /Q "%ROOT%installer\ZeronControl.iss" || exit /b 1
echo KURULUM HAZIR: %ROOT%build\
