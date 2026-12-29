param([switch]$Beta)
$ErrorActionPreference='Stop'
$here=$PSScriptRoot
$base=Split-Path (Split-Path $here)
$build=Join-Path ([IO.Path]::GetTempPath()) ('barq-apk-'+[guid]::NewGuid().ToString('N'))
$sdk=$env:ANDROID_HOME
$tools=Join-Path $sdk 'build-tools\36.0.0'
$android=Join-Path $sdk 'platforms\android-36\android.jar'
$target=Join-Path $base 'release13'
function Invoke-BarqBuildTool([string]$Executable,[string[]]$Arguments) {
  & $Executable @Arguments
  if($LASTEXITCODE -ne 0){throw "Build step failed at $Executable"}
}
foreach($folder in @($target,"$build\classes","$build\res\drawable-nodpi","$build\dex","$build\assets")){
  [IO.Directory]::CreateDirectory($folder) | Out-Null
}
Copy-Item -Path "$here\res\*" -Destination "$build\res" -Recurse
Get-ChildItem -LiteralPath "$base\barq-leap\dist" | Where-Object Name -NotIn 'get','downloads','media' |
    Copy-Item -Destination "$build\assets" -Recurse
Copy-Item -LiteralPath "$build\assets\art\app-192.png" -Destination "$build\res\drawable-nodpi\appicon.png"
$index=[IO.File]::ReadAllText("$build\assets\index.html").Replace('target="_blank"','target="_self"')
[IO.File]::WriteAllText("$build\assets\index.html",$index)
$invite=[IO.File]::ReadAllText("$build\assets\invite.js").Replace("if(navigator.share) {","if(true){location.href='barqshare://invite?text='+encodeURIComponent(text+' '+url);return} if(navigator.share) {").Replace("navigator.share?'share':'copy'","'share'").Replace("saveButton.disabled=true","saveButton.disabled=true;saveButton.hidden=true").Replace("message.textContent=t('holdSave')","message.textContent=t('scan')")
[IO.File]::WriteAllText("$build\assets\invite.js",$invite)
$manifest=[IO.File]::ReadAllText("$here\AndroidManifest.xml")
$activity=[IO.File]::ReadAllText("$here\GameActivity.java")
if($Beta){
 $manifest=$manifest.Replace('io.itch.barqleap.preview','studio.barqleap.skyislands').Replace('versionCode="13"','versionCode="14"').Replace('versionName="1.3"','versionName="1.3.1-beta"')
 $activity=$activity.Replace('io.itch.barqleap.preview','studio.barqleap.skyislands')
}
[IO.File]::WriteAllText("$build\AndroidManifest.xml",$manifest)
[IO.File]::WriteAllText("$build\GameActivity.java",$activity)
Set-Location -LiteralPath $build
Invoke-BarqBuildTool "$tools\aapt2.exe" @('compile','--dir','res','-o','res.zip')
Invoke-BarqBuildTool "$tools\aapt2.exe" @('link','-o','app.apk','-I',$android,'--manifest',"$build\AndroidManifest.xml",'-A','assets','res.zip')
Invoke-BarqBuildTool 'javac' @('-encoding','UTF-8','--release','8','-classpath',$android,'-d','classes',"$build\GameActivity.java")
Invoke-BarqBuildTool 'jar' @('cf','code.jar','-C','classes','.')
Invoke-BarqBuildTool 'java' @('-cp',"$tools\lib\d8.jar",'com.android.tools.r8.D8','--min-api','26','--lib',$android,'--output','dex','code.jar')
Invoke-BarqBuildTool 'jar' @('uf','app.apk','-C','dex','classes.dex')
Invoke-BarqBuildTool "$tools\zipalign.exe" @('-f','4','app.apk','aligned.apk')
if($Beta){
 $output=Join-Path $target 'Barq-Leap-1.3.1-beta.apk'
 & "$here\sign.ps1" -Source "$build\aligned.apk" -Target $output -KeyRoot "$base\private-android-signing"
}else{
$key=Join-Path $base 'barq-preview-only.jks'
if(!(Test-Path -LiteralPath $key)){
 Invoke-BarqBuildTool 'keytool' @('-genkeypair','-keystore',$key,'-alias','androiddebugkey','-storepass','android','-keypass','android','-dname','CN=Android Debug,O=Android,C=US','-keyalg','RSA','-keysize','2048','-validity','3650')
}
$output=Join-Path $target 'Barq-Leap-1.3-test.apk'
Invoke-BarqBuildTool 'java' @('-jar',"$tools\lib\apksigner.jar",'sign','--ks',$key,'--ks-pass','pass:android','--out',$output,'aligned.apk')
}
Invoke-BarqBuildTool 'java' @('-jar',"$tools\lib\apksigner.jar",'verify','--verbose',$output)
& "$tools\aapt.exe" dump badging $output | Select-String 'package:|sdkVersion|targetSdkVersion|launchable-activity|uses-permission'
