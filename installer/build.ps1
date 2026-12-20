param([switch]$TestInstall)
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot
Set-Location $root
New-Item -ItemType Directory -Path .cache,release -Force | Out-Null

# Compiler for this non-commercial open source release. Isolated portable install.
$compiler=Join-Path $root '.cache\inno\ISCC.exe'
if (!(Test-Path -LiteralPath $compiler)) {
    $download=Join-Path $root '.cache\is7.exe'
    if (!(Test-Path -LiteralPath $download)) {
        Invoke-WebRequest 'https://github.com/jrsoftware/issrc/releases/download/is-7_1_1/innosetup-7.1.1-x64.exe' -OutFile $download -TimeoutSec 180
    }
    if ((Get-FileHash $download).Hash -ne '8a5a6711c3766a6e5fb74f280ba0e3551e719ce94538d901fdbd1f8f9920b3f0') {throw 'Compiler checksum mismatch'}
    $argsInno=@('/PORTABLE=1','/CURRENTUSER','/VERYSILENT','/SUPPRESSMSGBOXES','/NORESTART','/NOICONS',('/DIR="'+(Split-Path $compiler)+'"'))
    $p=Start-Process -FilePath $download -ArgumentList $argsInno -PassThru -Wait -WindowStyle Hidden
    if ($p.ExitCode -ne 0) {throw 'Could not install portable compiler'}
}
$bootstrap=Join-Path $root '.cache\webviewsetup.exe'
if (!(Test-Path -LiteralPath $bootstrap)) {
    Invoke-WebRequest 'https://go.microsoft.com/fwlink/p/?LinkId=2124703' -OutFile $bootstrap -TimeoutSec 120
}
$sig=Get-AuthenticodeSignature -LiteralPath $bootstrap
if ($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -notmatch '^CN=Microsoft Corporation,') {
    throw 'Invalid Microsoft WebView2 signature'
}
# Start with a new folder, never packaging the developer's running installation.
$bin=(& .\build.ps1 -Release | Select-Object -Last 1)
if (!$bin -or !(Test-Path -LiteralPath "$bin\Leopard AC-02.exe")) {throw 'No app output'}
$files=@(Get-ChildItem $bin -File -Recurse)
if ($files | Where-Object { $_.Extension -in '.log','.lnk','.tmp','.json','.zip','.pdb' }) {throw 'Unexpected files in release'}
$target=Join-Path $root 'release'
$portable=Join-Path $target 'Leopard-AC-02-Portable-x64.zip'
$setup=Join-Path $target 'Leopard-AC-02-Setup-x64.exe'
Compress-Archive -Path "$bin\*" -DestinationPath $portable -Force
& $compiler /Q "/DBin=$bin" installer\Leopard.iss
if ($LASTEXITCODE) {throw 'Setup compilation failed'}
if ($TestInstall) {
    $work=Join-Path $root ('.cache\smoke-'+[guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $work | Out-Null
    & $compiler /Q "/DBin=$bin" /DSmokeTest "/O$work" installer\Leopard.iss
    if ($LASTEXITCODE) {throw 'Smoke test compilation failed'}
    $params=@('/VERYSILENT','/SUPPRESSMSGBOXES','/NORESTART','/NOICONS',('/DIR="'+$work+'\installed"'),('/LOG="'+$work+'\setup.log"'))
    $process=Start-Process -FilePath "$work\SmokeTest.exe" -ArgumentList $params -WindowStyle Hidden -Wait -PassThru
    if ($process.ExitCode) {throw "Smoke test failed, check $work\setup.log"}
    Expand-Archive -LiteralPath $portable -DestinationPath "$work\portable"
    foreach ($folder in 'installed','portable') {
        $actual=@(Get-ChildItem "$work\$folder" -File -Recurse)
        if ($actual.Count -ne $files.Count) {throw "Unexpected file count in $folder"}
        foreach ($f in $files) {
            $rel=$f.FullName.Substring($bin.Length+1)
            if ((Get-FileHash "$work\$folder\$rel").Hash -ne (Get-FileHash $f.FullName).Hash) {
                throw "File mismatch in $folder - $rel"
            }
        }
    }
    Select-String 'Missing WebView2' "$work\setup.log" | ForEach-Object { $_.Line }
    Write-Host "$($files.Count) files verified in both distributions"
}
Get-FileHash -Algorithm SHA256 -LiteralPath $setup,$portable | ForEach-Object {
    '{0}  {1}' -f $_.Hash.ToLowerInvariant(),(Split-Path $_.Path -Leaf)
} | Set-Content "$target\SHA256SUMS.txt" -Encoding ascii
Get-Content "$target\SHA256SUMS.txt"
