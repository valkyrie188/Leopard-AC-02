param([switch]$Stage,[switch]$Release)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$bin = Join-Path $PSScriptRoot 'dist'
if ($Stage) { $bin = Join-Path $PSScriptRoot 'tests\app' }
if ($Release) { $bin = Join-Path $PSScriptRoot ('.cache\build-' + [guid]::NewGuid().ToString('N')) }
$cache=Join-Path $PSScriptRoot '.cache'
New-Item -ItemType Directory -Force -Path $cache,"$bin\ui","$bin\cpu","$bin\licenses" | Out-Null
function Get-PinnedFile([string]$Name,[string]$Uri,[string]$Sha) {
    $file=Join-Path $cache $Name
    if (!(Test-Path -LiteralPath $file)) {Invoke-WebRequest -UseBasicParsing -Uri $Uri -OutFile $file -TimeoutSec 120}
    if ((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $Sha) {throw "Checksum mismatch: $Name"}
}
$upstream='https://raw.githubusercontent.com/LibreHardwareMonitor/LibreHardwareMonitor/v0.9.6'
Get-PinnedFile 'lhm.zip' 'https://github.com/LibreHardwareMonitor/LibreHardwareMonitor/releases/download/v0.9.6/LibreHardwareMonitor.zip' '086D9F1B5A99E643EDC2CFAAAC16051685B551E4C5AC0B32A57C58C0E529C001'
Get-PinnedFile 'webview.zip' 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.3537.50/microsoft.web.webview2.1.0.3537.50.nupkg' '5EA526BBD728ADDA0DA4D31219267E96460494A427E4894C4E09D9F320F4B9AA'
Get-PinnedFile 'lhm-LICENSE.txt' "$upstream/LICENSE" '1F256ECAD192880510E84AD60474EAB7589218784B9A50BC7CEEE34C2B91F1D5'
Get-PinnedFile 'lhm-NOTICE.txt' "$upstream/THIRD-PARTY-NOTICES.txt" 'A60D5EE62F4D700CAFF38566F42874D554B8B530437C72804FB28B958CFBDA9B'
foreach ($name in 'lhm','webview') {Expand-Archive -LiteralPath "$cache\$name.zip" -DestinationPath "$cache\$name" -Force}
foreach($name in 'Core','WinForms') {Copy-Item -LiteralPath "$cache\webview\lib\net462\Microsoft.Web.WebView2.$name.dll" -Destination $bin -Force}
Copy-Item -LiteralPath "$cache\webview\runtimes\win-x64\native\WebView2Loader.dll" -Destination $bin -Force
Copy-Item "$cache\lhm\*.dll" "$bin\cpu" -Exclude 'Aga.Controls.dll','OxyPlot*.dll','Microsoft.Win32.TaskScheduler.dll' -Force
Copy-Item "$cache\lhm-*.txt" "$bin\licenses" -Force
foreach($name in 'LICENSE','NOTICE') { Copy-Item -LiteralPath "$cache\webview\$name.txt" -Destination "$bin\licenses\WebView2-$name.txt" -Force }
Copy-Item 'src\ui\*' "$bin\ui" -Force
Copy-Item LICENSE,README.md,THIRD-PARTY.md $bin -Force
New-Item -ItemType Directory -Force -Path "$bin\examples" | Out-Null
Copy-Item 'examples\*.openpanel' "$bin\examples" -Force
$csc="$env:windir\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
& $csc /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 /out:"$bin\cpu\Leopard AC-02.Cpu.exe" /win32icon:src\studio.ico /r:"$bin\cpu\LibreHardwareMonitorLib.dll" src\reader\Reader.cs
if ($LASTEXITCODE) {throw 'Sensor build failed'}
$fx=Split-Path $csc
$meta="$env:windir\System32\WinMetadata"
$refs=@("/r:$fx\System.Runtime.dll","/r:$fx\System.Runtime.WindowsRuntime.dll","/r:$fx\System.Runtime.InteropServices.WindowsRuntime.dll","/r:$meta\Windows.Graphics.winmd","/r:$meta\Windows.Foundation.winmd","/r:$meta\Windows.Storage.winmd")
& $csc /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 @refs /out:"$bin\Leopard AC-02.exe" /win32icon:src\studio.ico /r:System.Web.Extensions.dll /r:System.Management.dll /r:"$bin\Microsoft.Web.WebView2.WinForms.dll" /r:"$bin\Microsoft.Web.WebView2.Core.dll" src\*.cs
if ($LASTEXITCODE) {throw 'Build failed'}
if ($Release) { Write-Output $bin }
