$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
& .\build.ps1 -Stage
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /platform:x64 /codepage:65001 /out:tests\app\SensorTest.exe src\Temperature.cs tests\SensorTest.cs
if ($LASTEXITCODE) { throw 'Sensor test build failed' }
.\tests\app\SensorTest.exe
if ($LASTEXITCODE) { throw 'No CPU temperature data' }
