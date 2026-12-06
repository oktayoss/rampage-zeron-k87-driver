; Zeron Control kurulum programı (Inno Setup 6)
; Derleme: app\installer.bat  →  app\build\ZeronControlSetup-<sürüm>.exe

#define AppName "Zeron Control"
#define AppVersion "1.1.0"
#define AppExe "ZeronControl.exe"

[Setup]
AppId={{8F3C2A71-5B4E-4C1D-9A6E-2E7B0D4F9C13}
AppName={#AppName}
AppVersion={#AppVersion}
AppVerName={#AppName} {#AppVersion}
AppPublisher=oktayoss
AppPublisherURL=https://github.com/oktayoss/rampage-zeron-k87-driver
AppSupportURL=https://github.com/oktayoss/rampage-zeron-k87-driver/issues
AppUpdatesURL=https://github.com/oktayoss/rampage-zeron-k87-driver/releases
DefaultDirName={localappdata}\Programs\ZeronControl
DisableDirPage=yes
DisableProgramGroupPage=yes
DisableReadyPage=yes
PrivilegesRequired=lowest
OutputDir=..\build
OutputBaseFilename=ZeronControlSetup-{#AppVersion}
SetupIconFile=..\res\app.ico
UninstallDisplayIcon={app}\{#AppExe}
UninstallDisplayName={#AppName}
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0
; Uygulama açıksa kurulum kendisi kapatır (bkz. [Code]); Windows'un "uygulamaları kapat" sayfası gerekmez
CloseApplications=no
VersionInfoVersion={#AppVersion}
VersionInfoDescription={#AppName} Setup

[Languages]
Name: "turkish"; MessagesFile: "compiler:Languages\Turkish.isl"
Name: "english"; MessagesFile: "compiler:Default.isl"

[CustomMessages]
turkish.AppComment=Rampage K87 Zeron klavye kontrol uygulaması
english.AppComment=Control app for the Rampage K87 Zeron keyboard

[Tasks]
; işaretsiz bırakılırsa sadece Başlat menüsüne eklenir (Windows aramasında çıkar)
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Files]
Source: "..\build\{#AppExe}"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\build\ui\*"; DestDir: "{app}\ui"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autoprograms}\{#AppName}"; Filename: "{app}\{#AppExe}"; Comment: "{cm:AppComment}"
Name: "{autodesktop}\{#AppName}"; Filename: "{app}\{#AppExe}"; Tasks: desktopicon

[Registry]
; kurulum dili uygulamanın varsayılan dili olur (uygulamada Ayarlar > Dil ile değiştirilebilir)
Root: HKCU; Subkey: "Software\ZeronControl"; ValueType: string; ValueName: "Language"; ValueData: "tr"; Languages: turkish; Flags: uninsdeletekey
Root: HKCU; Subkey: "Software\ZeronControl"; ValueType: string; ValueName: "Language"; ValueData: "en"; Languages: english; Flags: uninsdeletekey
; "Windows ile başlat" kaydını uygulama kendisi yazar; kaldırırken silinsin
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Run"; ValueType: none; ValueName: "ZeronControl"; Flags: uninsdeletevalue

[Run]
Filename: "{app}\{#AppExe}"; Description: "{cm:LaunchProgram,{#AppName}}"; Flags: nowait postinstall skipifsilent
; uygulama içinden yapılan (sessiz) güncellemeden sonra uygulamayı yeniden aç
Filename: "{app}\{#AppExe}"; Flags: nowait; Check: IsSilentUpdate

[UninstallRun]
Filename: "{cmd}"; Parameters: "/c taskkill /im {#AppExe} /f"; Flags: runhidden; RunOnceId: "KillApp"

[Code]
// "Kur"a basılınca çalışan uygulamayı kapat (tepside çalıştığı için kendi kendine kapanmaz)
function PrepareToInstall(var NeedsRestart: Boolean): String;
var
  Code: Integer;
begin
  Exec(ExpandConstant('{sys}\taskkill.exe'), '/f /im {#AppExe}', '', SW_HIDE, ewWaitUntilTerminated, Code);
  if Code = 0 then Sleep(700);
  Result := '';
end;

function IsSilentUpdate: Boolean;
begin
  Result := WizardSilent;
end;
