$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /codepage:65001 /out:PanelTest.exe /r:System.Web.Extensions.dll ..\src\Panel.cs PanelTest.cs
if ($LASTEXITCODE) { throw 'Compile test failed' }
.\PanelTest.exe
if ($LASTEXITCODE) { throw 'Protocol test failed' }
New-Item -ItemType Directory -Path app\ui -Force | Out-Null
& ..\build.ps1 -Stage
Set-Location $PSScriptRoot
Copy-Item ..\src\ui\* app\ui -Force
$samples=@{}
foreach ($ext in 'webm','mp4','gif') { $samples[$ext]=[Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $PSScriptRoot "motion.$ext"))) }
$layouts=@(Get-ChildItem app\examples\*.openpanel | ForEach-Object {Get-Content -LiteralPath $_.FullName -Raw -Encoding utf8})
Add-Content -Path app\ui\library.js -Encoding utf8 -Value ("const samples="+($samples | ConvertTo-Json -Compress)+";const layouts="+($layouts | ConvertTo-Json -Compress)+";")
Get-Content -Raw media.js | Add-Content -Path app\ui\library.js -Encoding utf8
$start=Get-Date
$proc=Start-Process -FilePath '.\app\Leopard AC-02.exe' -ArgumentList '--test' -WorkingDirectory $PSScriptRoot -PassThru -WindowStyle Hidden
if (!$proc.WaitForExit(18000)) {throw 'Timeout'}
if ((Get-Item test.json).LastWriteTime -lt (Get-Date).AddSeconds(-20)) {throw 'No new report'}
$r=Get-Content test.json -Raw | ConvertFrom-Json
$r.mediaResult | ConvertTo-Json -Depth 5
if (!$r.mediaResult.groups) {throw 'Layer submenu test failed'}
$r.drives | Format-Table id,total,free,used
$r.results | Format-Table name,jpeg,size,bounds
if (!(Test-Path -LiteralPath 'export-test.openpanel') -or (Get-Item 'export-test.openpanel').LastWriteTime -lt $start) {throw 'File export failed'}
if ((Get-Content 'export-test.openpanel' -Raw | ConvertFrom-Json).format -ne 'OpenPanel') {throw 'Wrong format'}
if (!$r.mediaResult.strip -or !$r.mediaResult.clocks -or !$r.mediaResult.rates -or !$r.mediaResult.projection -or !$r.mediaResult.login -or $r.mediaResult.examples -ne 3 -or !$r.mediaResult.gallery -or !$r.mediaResult.packages -or !$r.mediaResult.disks -or !$r.mediaResult.cpu -or !$r.mediaResult.single -or !$r.moved -or !$r.undo -or !$r.mediaResult.reopened -or !$r.mediaResult.saved -or !$r.mediaResult.done -or $r.mediaResult.error) {throw 'UI test failed'}
foreach($template in $r.results) {
    if(!$template.jpeg -or $template.size -gt 51200 -or ($template.bounds | Where-Object {$_ -lt 0})) {throw "Invalid frame"}
}
Copy-Item '..\src\ui\library.js' 'app\ui\library.js' -Force
$start=Get-Date
$proc=Start-Process -FilePath '.\app\Leopard AC-02.exe' -ArgumentList '--test','--tray' -WorkingDirectory $PSScriptRoot -PassThru -WindowStyle Hidden
if (!$proc.WaitForExit(18000)) {throw 'Tray timeout'}
if ((Get-Item tray-test.json).LastWriteTime -lt $start) {throw 'No tray report'}
$tray=Get-Content tray-test.json -Raw | ConvertFrom-Json
$tray | Format-List
if (!$tray.hidden -or !$tray.reopened -or !$tray.restored -or !$tray.minimized -or !$tray.web) {throw 'Tray test failed'}
