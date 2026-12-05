#define Version "1.4.0"
#define Origen "..\dist\Yokeyz"

[Setup]
AppId={{6F2B8E5C-3A71-4D2E-9C4B-7E1A5D9F0B23}
AppName=Yokeyz
AppVersion={#Version}
AppVerName=Yokeyz {#Version}
AppPublisher=yokyznt
AppPublisherURL=https://github.com/yokyznt/yokeyz
DefaultDirName={localappdata}\Programs\Yokeyz
DefaultGroupName=Yokeyz
DisableProgramGroupPage=yes
DisableDirPage=auto
PrivilegesRequired=lowest
OutputDir=..\dist
OutputBaseFilename=Yokeyz-{#Version}-Setup
SetupIconFile=..\icono.ico
UninstallDisplayIcon={app}\Yokeyz.exe
UninstallDisplayName=Yokeyz
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
WizardImageFile=asistente.bmp
WizardSmallImageFile=asistente-chico.bmp
WizardImageStretch=no
WizardImageBackColor=$000000
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
CloseApplications=yes
RestartApplications=no
VersionInfoVersion={#Version}
VersionInfoProductName=Yokeyz
VersionInfoDescription=Personaliza tu teclado RongYuan (Attack Shark, Akko, MonsGeek...)

[Languages]
Name: "es"; MessagesFile: "compiler:Languages\Spanish.isl"

[Tasks]
Name: "escritorio"; Description: "Crear un acceso en el escritorio"; GroupDescription: "Accesos:"

[Files]
Source: "{#Origen}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{userprograms}\Yokeyz"; Filename: "{app}\Yokeyz.exe"; Comment: "Personaliza tu teclado"
Name: "{userdesktop}\Yokeyz"; Filename: "{app}\Yokeyz.exe"; Tasks: escritorio

[Run]
Filename: "{app}\Yokeyz.exe"; Description: "Abrir Yokeyz"; Flags: nowait postinstall skipifsilent

[InstallDelete]
Type: filesandordirs; Name: "{app}\ui"
Type: filesandordirs; Name: "{app}\runtimes"
Type: files; Name: "{app}\*.dll"
Type: files; Name: "{app}\*.xml"
Type: files; Name: "{app}\*.pdb"
Type: files; Name: "{app}\Yokeyz.deps.json"
Type: files; Name: "{app}\Yokeyz.runtimeconfig.json"

[Code]
function TieneWebView2: Boolean;
var
  V: String;
begin
  Result :=
    (RegQueryStringValue(HKLM, 'SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', V) and (V <> '') and (V <> '0.0.0.0')) or
    (RegQueryStringValue(HKLM, 'SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', V) and (V <> '') and (V <> '0.0.0.0')) or
    (RegQueryStringValue(HKCU, 'Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', V) and (V <> '') and (V <> '0.0.0.0'));
end;

procedure CurStepChanged(CurStep: TSetupStep);
var
  Codigo: Integer;
begin
  if CurStep = ssInstall then
    Exec(ExpandConstant('{sys}\taskkill.exe'), '/IM Yokeyz.exe /F', '', SW_HIDE, ewWaitUntilTerminated, Codigo);
  if (CurStep = ssPostInstall) and (not TieneWebView2) and (not WizardSilent) then
    if MsgBox('Yokeyz necesita Microsoft Edge WebView2, que no está en esta PC.' #13#10 '¿Abrir la página para descargarlo?', mbConfirmation, MB_YESNO) = IDYES then
      ShellExec('open', 'https://go.microsoft.com/fwlink/p/?LinkId=2124703', '', '', SW_SHOWNORMAL, ewNoWait, Codigo);
end;
