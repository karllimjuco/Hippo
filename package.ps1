$ErrorActionPreference="Stop"
$PSNativeCommandUseErrorActionPreference=$true
$t=(Resolve-Path ../tools).Path
$j=(Get-ChildItem "$t/jdk*/bin" | Select-Object -First 1).FullName
New-Item -ItemType Directory -Force build,build/classes | Out-Null
& "$t/aapt2.exe" compile --dir res -o build/res.zip
& "$t/aapt2.exe" link -I "$t/android.jar" --manifest AndroidManifest.xml -A assets -o build/unsigned.apk build/res.zip
& "$j/javac.exe" --release 8 -classpath "$t/android.jar" -d build/classes ReaderActivity.java Dex.java HippoWidget.java
& "$j/jar.exe" cf build/code.jar -C build/classes .
& "$j/java.exe" -cp "$t/r8.jar" com.android.tools.r8.D8 --min-api 26 --lib "$t/android.jar" --output build build/code.jar
node align.cjs
if(!(Test-Path "$t/hippo.p12")){
 $env:HIPPO_PASSWORD=[guid]::NewGuid().ToString()
 $env:HIPPO_PASSWORD | Set-Content "$t/hippo.pass"
 & "$j/keytool.exe" -genkeypair -alias hippo -keystore "$t/hippo.p12" -storepass:env HIPPO_PASSWORD -keyalg RSA -keysize 2048 -validity 9000 -dname "CN=Hippo Local Test"
}
$env:HIPPO_PASSWORD=Get-Content "$t/hippo.pass"
& "$j/java.exe" -cp "$t/signer.jar" Sign.java "$t/hippo.p12" build/unsigned.apk build/Hippo.apk
& "$t/aapt2.exe" dump badging build/Hippo.apk | Select-Object -First 14



