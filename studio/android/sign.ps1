param([string]$Source,[string]$Target,[string]$KeyRoot)
$ErrorActionPreference='Stop'
$keys=[IO.Directory]::CreateDirectory($KeyRoot)
$key=Join-Path $keys.FullName 'barq-upload.p12'
$protected=Join-Path $keys.FullName 'barq-upload.dpapi'
$cert=Join-Path $keys.FullName 'barq-upload.cer'
$scope=[Security.Cryptography.DataProtectionScope]::CurrentUser
if((Test-Path -LiteralPath $key) -ne (Test-Path -LiteralPath $protected)){
  throw 'Restore the matching signing identity before rebuilding.'
}
try {
 if(!(Test-Path -LiteralPath $key)){
  $bytes=[Security.Cryptography.RandomNumberGenerator]::GetBytes(36)
  $wrapped=[Security.Cryptography.ProtectedData]::Protect($bytes,$null,$scope)
  [IO.File]::WriteAllBytes($protected,$wrapped)
  $env:BARQ_APK_SIGN=[Convert]::ToBase64String($bytes)
  & keytool -genkeypair -keystore $key -alias barq-upload -storetype PKCS12 -storepass:env BARQ_APK_SIGN -keypass:env BARQ_APK_SIGN -keyalg RSA -keysize 3072 -validity 12500 -dname 'CN=Barq Leap'
  if($LASTEXITCODE -ne 0){throw 'Could not create signing identity'}
  & keytool -exportcert -keystore $key -storepass:env BARQ_APK_SIGN -alias barq-upload -file $cert
  if($LASTEXITCODE -ne 0){throw 'Cannot export public certificate'}
 }else{
  $bytes=[Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($protected),$null,$scope)
  $env:BARQ_APK_SIGN=[Convert]::ToBase64String($bytes)
 }
 $signer=Join-Path $env:ANDROID_HOME 'build-tools\36.0.0\lib\apksigner.jar'
 & java -jar $signer sign --ks $key --ks-pass env:BARQ_APK_SIGN --v4-signing-enabled false --out $Target $Source
 if($LASTEXITCODE -ne 0){throw 'Android signing failed'}
}finally{
 $env:BARQ_APK_SIGN=$null
 if($null -ne $bytes){[Array]::Clear($bytes,0,$bytes.Length)}
}
