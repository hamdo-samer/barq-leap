$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot
$src=Join-Path $root 'barq-leap\dist'
$out=Join-Path $root 'release13'
$stage=Join-Path ([IO.Path]::GetTempPath()) ('barq13-'+[guid]::NewGuid().ToString('N'))
Add-Type -AssemblyName System.IO.Compression.FileSystem
[IO.Directory]::CreateDirectory($out) | Out-Null
foreach($name in @('Web','Desktop','Yandex')){
  $folder=Join-Path $stage $name
  [IO.Directory]::CreateDirectory($folder) | Out-Null
  Get-ChildItem -LiteralPath $src | Where-Object Name -NotIn 'get','downloads','media' | Copy-Item -Destination $folder -Recurse
  $index=Join-Path $folder 'index.html'
  $html=[IO.File]::ReadAllText($index)
  if($name -eq 'Yandex'){
    $html=$html.Replace('<script src="engine.js">','<script>window.barqPortal="yandex"</script><script src="/sdk.js"></script><script src="engine.js">')
    $html=$html.Replace('https://hamdoboariqledupst.itch.io/barq-leap/donate','#')
    $html=$html.Replace('<link rel="manifest" href="manifest.webmanifest">','')
    $html=$html.Replace('<meta property="og:image" content="https://barq-leap.authenticcalf32.chatgpt.site/cover.jpg">','')
    [IO.File]::WriteAllText($index,$html)
  }
  if($name -eq 'Desktop'){
    $readme="قفزة برق 1.3 — فك الضغط ثم افتح index.html في متصفح حديث. اضغط مطولًا أو استخدم مفتاح المسافة. الأزياء متاحة بالبلورات. دعم اللعبة اختياري ويحتاج إلى الإنترنت. قد يقيّد المتصفح حفظ التقدم عند الفتح المحلي.`r`n`r`nBarq Leap 1.3 — Extract the entire folder. Open index.html in your browser. Hold and release Space to jump. Local saves depend on browser settings.`r`n`r`nBarq Leap 1.3 — Tüm dosyaları çıkart. Tarayıcıda index.html dosyasını aç. Zıplamak için boşluk tuşuna basılı tut ve bırak."
    [IO.File]::WriteAllText((Join-Path $folder 'PLAY.txt'),$readme)
  }
  $zip=Join-Path $out ("Barq-Leap-1.3-"+$name+".zip")
  [IO.Compression.ZipFile]::CreateFromDirectory($folder,$zip,[IO.Compression.CompressionLevel]::Optimal,$false)
  $test=Join-Path $stage ("restored-"+$name)
  [IO.Compression.ZipFile]::ExtractToDirectory($zip,$test)
  $files=Get-ChildItem -LiteralPath $folder -File -Recurse
  foreach($f in $files){
    $rel=[IO.Path]::GetRelativePath($folder,$f.FullName)
    if((Get-FileHash -LiteralPath $f.FullName).Hash -ne (Get-FileHash -LiteralPath (Join-Path $test $rel)).Hash){throw $rel}
  }
  Write-Output "$name $($files.Count) files verified"
}
$apk=Join-Path $out 'Barq-Leap-1.3-test.apk'
$apkd=Join-Path $stage 'apk'
[IO.Compression.ZipFile]::ExtractToDirectory($apk,$apkd)
foreach($f in @('AndroidManifest.xml','classes.dex','assets/index.html','assets/words.js','assets/art/hero.webp')){
 if(!(Test-Path -LiteralPath (Join-Path $apkd $f))){throw $f}
}
node --check "$apkd\assets\invite.js"
if($LASTEXITCODE -ne 0){throw 'Android share script'}
Get-ChildItem -File -LiteralPath $out | Select-Object Name,Length
