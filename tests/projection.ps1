# Interactive, opt-in test. Requires Parsec VDD and a single physical screen.
$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
$fx="$env:windir\Microsoft.NET\Framework64\v4.0.30319"
$meta="$env:windir\System32\WinMetadata"
$refs=@("/r:$fx\System.Runtime.dll","/r:$fx\System.Runtime.WindowsRuntime.dll","/r:$fx\System.Runtime.InteropServices.WindowsRuntime.dll","/r:$meta\Windows.Graphics.winmd","/r:$meta\Windows.Foundation.winmd","/r:$meta\Windows.Storage.winmd")
& "$fx\csc.exe" /nologo /platform:x64 /codepage:65001 @refs /r:System.Web.Extensions.dll /out:tests\ProjectionTest.exe src\VirtualScreen.cs src\WindowCapture.cs src\Panel.cs src\Projector.cs tests\ProjectionTest.cs
if($LASTEXITCODE){throw 'Projection test build failed'}
.\tests\ProjectionTest.exe
if($LASTEXITCODE){throw 'Projection test failed'}
