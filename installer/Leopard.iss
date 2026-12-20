#define Product "Leopard AC-02"
#define Version GetVersionNumbersString(Bin + "\Leopard AC-02.exe")
[Setup]
AppName={#Product}
AppVersion={#Version}
VersionInfoVersion={#Version}
AppPublisher=Leopard AC-02 contributors
ArchitecturesAllowed=x64os
ArchitecturesInstallIn64BitMode=x64os
MinVersion=10.0.19044
WizardStyle=modern dynamic
DefaultDirName={autopf}\{#Product}
DisableProgramGroupPage=yes
DisableDirPage=yes
DisableWelcomePage=yes
UninstallDisplayIcon={app}\{#Product}.exe
SetupIconFile=..\src\studio.ico
Compression=lzma2
SolidCompression=yes
OutputDir=..\release
#ifdef SmokeTest
AppId=Leopard-AC-02-SmokeTest
PrivilegesRequired=lowest
OutputBaseFilename=SmokeTest
Uninstallable=no
CreateUninstallRegKey=no
#else
AppId=Leopard-AC-02
PrivilegesRequired=admin
OutputBaseFilename=Leopard-AC-02-Setup-x64
AppMutex=Leopard AC-02
#endif

[Messages]
ButtonNext=&Tiếp tục >
ButtonBack=< &Quay lại
ButtonInstall=&Cài đặt
ButtonCancel=Hủy
ButtonFinish=&Hoàn tất
WizardSelectTasks=Thành phần cài đặt
SelectTasksDesc=Chọn tính năng của Leopard AC-02
SelectTasksLabel2=WebView2 sẽ được cài tự động nếu thiếu. Các trình điều khiển được chọn sẽ tải từ nhà phát hành và cần kết nối Internet. Bạn có thể bỏ chọn và chạy lại bộ cài sau.
WizardReady=Sẵn sàng cài đặt
ReadyLabel1=Bộ cài đã sẵn sàng cài đặt [name].
ReadyLabel2a=Chọn Cài đặt để tiếp tục hoặc Quay lại để đổi lựa chọn.
ReadyLabel2b=Chọn Cài đặt để tiếp tục.
ReadyMemoTasks=Tùy chọn
ReadyMemoDir=Thư mục cài đặt
FinishedRestartLabel=Để Windows nhận đầy đủ các thành phần mới, bạn cần khởi động lại máy. Bạn muốn khởi động lại ngay bây giờ không?
YesRadio=Khởi động lại ngay
NoRadio=Để sau
WizardPreparing=Chuẩn bị cài đặt
PreparingDesc=Đang kiểm tra thành phần cần thiết cho [name].
WizardInstalling=Cài đặt Leopard AC-02
InstallingLabel=Đang cài [name] trên máy tính.
FinishedHeadingLabel=Hoàn tất cài đặt [name]
FinishedLabelNoIcons=Đã cài đặt [name].
FinishedLabel=Đã cài [name]. Bạn có thể mở ứng dụng từ menu Start.

[Tasks]
Name: desktop; Description: "Tạo biểu tượng trên màn hình nền"; GroupDescription: "Lối tắt"
Name: pawn; Description: "PawnIO 2.2  ·  Nhiệt độ và xung CPU"; GroupDescription: "Trình điều khiển tùy chọn"; Check: NeedPawn; Flags: checkedonce
Name: vdd; Description: "Parsec VDD 0.45  ·  Màn hình mở rộng 1440 × 720"; GroupDescription: "Trình điều khiển tùy chọn"; Check: NeedVDD; Flags: checkedonce

[Files]
Source: "..\.cache\webviewsetup.exe"; Flags: dontcopy
Source: "{#Bin}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

#ifndef SmokeTest
[Icons]
Name: "{commonprograms}\{#Product}"; Filename: "{app}\{#Product}.exe"
Name: "{commondesktop}\{#Product}"; Filename: "{app}\{#Product}.exe"; Tasks: desktop
[Run]
Filename: "{app}\{#Product}.exe"; Description: "Mở Leopard AC-02"; Flags: nowait postinstall skipifsilent runasoriginaluser
#endif

[Code]
const
  PawnHash = '1F519A22E47187F70A1379A48CA604981C4FCF694F4E65B734AAA74A9FBA3032';
  VddHash = 'E23332448FDAF5AA017CB308DB5EF6855FAC526A7DED05D80C039404126D5362';
  PawnUrl = 'https://github.com/namazso/PawnIO.Setup/releases/download/2.2.0/PawnIO_setup.exe';
  VddUrl = 'https://builds.parsec.app/vdd/parsec-vdd-0.45.0.0.exe';
  WebKey = 'SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}';

var
  RestartPending: Boolean;

function NeedRestart: Boolean;
begin
  Result := RestartPending;
end;

function NeedPawn: Boolean;
begin
  Result := not RegKeyExists(HKLM64, 'SYSTEM\CurrentControlSet\Services\PawnIO');
end;

function NeedVDD: Boolean;
begin
  Result := not RegKeyExists(HKLM64, 'SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\ParsecVDD')
        and not RegKeyExists(HKLM32, 'SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\ParsecVDD');
end;

function NeedWeb: Boolean;
var V: String;
begin
  Result := not RegQueryStringValue(HKLM32, WebKey, 'pv', V) or (V = '') or (V = '0.0.0.0');
end;

function InitializeSetup: Boolean;
var Release: Cardinal;
begin
  Result := RegQueryDWordValue(HKLM64,'SOFTWARE\Microsoft\NET Framework Setup\NDP\v4\Full','Release',Release)
            and (Release >= 528040);
  if not Result then
    SuppressibleMsgBox('Cần .NET Framework 4.8 tích hợp trong Windows 10 21H2 hoặc Windows 11. Hãy sửa Windows bằng Windows Update rồi thử lại.',mbError,MB_OK,IDOK);
end;

function AddWideMode: Boolean;
var I: Integer; K,Free: String; W,H,F: Cardinal;
begin
  Result := False;
  Free := '';
  for I := 0 to 4 do begin
    K := 'SOFTWARE\Parsec\vdd\' + IntToStr(I);
    if RegKeyExists(HKLM64,K) then begin
      if RegQueryDWordValue(HKLM64,K,'width',W) and RegQueryDWordValue(HKLM64,K,'height',H)
          and RegQueryDWordValue(HKLM64,K,'hz',F) and (W=1440) and (H=720) and (F=60) then exit;
    end else if Free='' then Free := K;
  end;
  if Free='' then begin Log('No free VDD mode slot');exit;end;
  Result := RegWriteDWordValue(HKLM64,Free,'width',1440) and
    RegWriteDWordValue(HKLM64,Free,'height',720) and RegWriteDWordValue(HKLM64,Free,'hz',60);
end;

function InstallTool(const FileName, Args, Hash: String; var Reboot: Boolean): Boolean;
var Code: Integer; Path: String;
begin
  Path := ExpandConstant('{tmp}\')+FileName;
  if (Hash<>'') and (CompareText(GetSHA256OfFile(Path),Hash)<>0) then
    RaiseException('SHA-256 không khớp: '+FileName);
  Result := Exec(Path,Args,ExpandConstant('{tmp}'),SW_HIDE,ewWaitUntilTerminated,Code);
  Log(Format('%s exit code %d',[FileName,Code]));
  Result := Result and ((Code=0) or (Code=3010));
  if Result and (Code=3010) then Reboot := True;
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
var Page: TDownloadWizardPage; Pawn,Vdd,Web: Boolean;
begin
  Result := '';
  Web := NeedWeb;
  Pawn := NeedPawn and WizardIsTaskSelected('pawn');
  Vdd := NeedVDD and WizardIsTaskSelected('vdd');
  Log(Format('Missing WebView2 %d; install PawnIO %d; install VDD %d',[Ord(Web),Ord(Pawn),Ord(Vdd)]));
#ifdef SmokeTest
  Exit;
#endif
  if not (Web or Pawn or Vdd) then Exit;
  Page := CreateDownloadPage('Thành phần hệ thống','Đang tải và kiểm tra bộ cài từ nhà phát hành',nil);
  Page.ShowBaseNameInsteadOfUrl := True;
  if Pawn then Page.Add(PawnUrl,'PawnIO_setup.exe',PawnHash);
  if Vdd then Page.Add(VddUrl,'parsec-vdd.exe',VddHash);
  Page.Show;
  try
    try
      if Pawn or Vdd then Page.Download;
      if Web then begin
        Page.SetText('Đang cài Microsoft Edge WebView2 Runtime…','');
        ExtractTemporaryFile('webviewsetup.exe');
        if not InstallTool('webviewsetup.exe','/silent /install','',RestartPending) or NeedWeb then
          RaiseException('Chưa cài được Microsoft WebView2. Hãy kiểm tra Internet và thử lại.');
      end;
      if Pawn then begin
        Page.SetText('Đang cài PawnIO…','');
        if not InstallTool('PawnIO_setup.exe','-install -silent',PawnHash,RestartPending) or NeedPawn then
          RaiseException('Không phát hiện PawnIO sau khi cài đặt.');
      end;
      if Vdd then begin
        Page.SetText('Đang cài Parsec Virtual Display Driver…','');
        if not InstallTool('parsec-vdd.exe','/S',VddHash,RestartPending) or NeedVDD then
          RaiseException('Không phát hiện Parsec VDD sau khi cài đặt.');
        if AddWideMode then RestartPending := True;
      end;
    except
      Result := GetExceptionMessage + #13#10 + 'Thử lại hoặc quay lại để bỏ chọn trình điều khiển tùy chọn.';
    end;
  finally
    Page.Hide;
  end;
end;

procedure CurUninstallStepChanged(Step: TUninstallStep);
var V,Cmd,K: String;
begin
  if Step<>usUninstall then exit;
  K := 'Software\Microsoft\Windows\CurrentVersion\Run';
  Cmd := ExpandConstant('"{app}\Leopard AC-02.exe" --tray --live');
  if RegQueryStringValue(HKCU,K,'Leopard AC-02',V) and
    ((CompareText(V,Cmd)=0) or (CompareText(V,Cmd+' --sensor')=0)) then
      RegDeleteValue(HKCU,K,'Leopard AC-02');
end;
