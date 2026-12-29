param([string]$Version='1.3.2')
$ErrorActionPreference='Stop'
if ($Version -notmatch '^\d+\.\d+\.\d+$'){throw 'Invalid version'}
$base=Split-Path -Parent $PSScriptRoot
$source=Join-Path $base 'barq-leap\dist'
$out=Join-Path $base "release13\Barq-Leap-$Version-Yandex.zip"
if(Test-Path $out){throw 'Package already exists'}
$stage=Join-Path ([IO.Path]::GetTempPath()) ('barq-catalog-'+[guid]::NewGuid().ToString('N'))
[void][IO.Directory]::CreateDirectory($stage)
Get-ChildItem -LiteralPath $source | Where-Object Name -NotIn 'get','media','downloads','sw.js','manifest.webmanifest','cover.jpg' | Copy-Item -Destination $stage -Recurse
$index=Join-Path $stage 'index.html'
$html=[IO.File]::ReadAllText($index).Replace('<script src="engine.js">','<script>window.barqPortal="yandex"</script><script src="/sdk.js"></script><script src="engine.js">')
$html=$html.Replace('https://hamdoboariqledupst.itch.io/barq-leap/donate','#')
$html=$html.Replace('<link rel="manifest" href="manifest.webmanifest">','')
$html=$html.Replace('<meta property="og:image" content="https://barq-leap.authenticcalf32.chatgpt.site/cover.jpg">','')
if($html -notmatch 'src="/sdk.js"' -or $html -match '(?:href|src|content)="https?://|manifest.webmanifest'){throw 'Review remaining external links or SDK'}
[IO.File]::WriteAllText($index,$html)
Add-Type -AssemblyName System.IO.Compression.FileSystem
[IO.Compression.ZipFile]::CreateFromDirectory($stage,$out,[IO.Compression.CompressionLevel]::Optimal,$false)
$test=$stage+'-restored'
[IO.Compression.ZipFile]::ExtractToDirectory($out,$test)
$files=Get-ChildItem -LiteralPath $stage -File -Recurse
if(($files | Measure-Object Length -Sum).Sum -gt 100000000){throw 'Package too large'}
foreach($f in $files){
 $rel=[IO.Path]::GetRelativePath($stage,$f.FullName)
 if($rel -match '[^a-zA-Z0-9_./\\-]'){throw $rel}
 if((Get-FileHash -LiteralPath $f.FullName).Hash -ne (Get-FileHash -LiteralPath (Join-Path $test $rel)).Hash){throw $rel}
}
$env:BARQ_STAGE=$test
try{
 node --test (Join-Path $base 'barq-leap\tests\portal.test.cjs')
 if($LASTEXITCODE){throw 'Portal tests failed'}
}finally{Remove-Item -LiteralPath Env:BARQ_STAGE}
Write-Output "Yandex $Version $($files.Count) verified files."
