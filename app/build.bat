@echo off
setlocal
set ROOT=%~dp0
set WV2=%ROOT%third_party\webview2\build\native

rem WebView2 SDK yoksa NuGet'ten indir
if not exist "%WV2%\include\WebView2.h" (
  echo WebView2 SDK indiriliyor...
  powershell -NoProfile -Command "$ErrorActionPreference='Stop'; $z=Join-Path $env:TEMP 'webview2.zip'; Invoke-WebRequest 'https://www.nuget.org/api/v2/package/Microsoft.Web.WebView2/1.0.4370.26' -OutFile $z; Expand-Archive $z '%ROOT%third_party\webview2' -Force; Remove-Item $z" || exit /b 1
)

rem Visual Studio C++ araçlarını bul
set VSWHERE=%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe
for /f "usebackq delims=" %%i in (`"%VSWHERE%" -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath`) do set VSDIR=%%i
if not defined VSDIR (
  echo Visual Studio C++ araclari bulunamadi. "Desktop development with C++" ile Visual Studio kurun.
  exit /b 1
)
call "%VSDIR%\VC\Auxiliary\Build\vcvars64.bat" >nul || exit /b 1
if not exist "%ROOT%build\obj" mkdir "%ROOT%build\obj"

rem simge ve sürüm bilgisi
rc /nologo /fo "%ROOT%build\obj\app.res" "%ROOT%res\app.rc" || exit /b 1

cl /nologo /std:c++20 /EHsc /O2 /MT /utf-8 /W3 /DUNICODE /D_UNICODE /DNOMINMAX /DWIN32_LEAN_AND_MEAN ^
  /I"%WV2%\include" /Fo"%ROOT%build\obj\\" ^
  "%ROOT%src\main.cpp" "%ROOT%src\device.cpp" "%ROOT%src\macro.cpp" "%ROOT%src\update.cpp" ^
  /Fe"%ROOT%build\ZeronControl.exe" ^
  /link /SUBSYSTEM:WINDOWS "%ROOT%build\obj\app.res" "%WV2%\x64\WebView2LoaderStatic.lib" ^
  user32.lib gdi32.lib shell32.lib ole32.lib oleaut32.lib dwmapi.lib hid.lib setupapi.lib advapi32.lib version.lib comdlg32.lib winhttp.lib || exit /b 1

if exist "%ROOT%build\ui" rmdir /s /q "%ROOT%build\ui"
xcopy /E /I /Y /Q "%ROOT%ui" "%ROOT%build\ui" >nul
echo DERLEME TAMAM: %ROOT%build\ZeronControl.exe
