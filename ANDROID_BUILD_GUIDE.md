# AETHER Android Build & Deployment Guide (v1.0.0)

## 1. Prerequisites
- **Node.js:** Node 20 LTS or Node 24 LTS
- **Java:** OpenJDK 17 LTS
- **Android SDK:** Command-Line Tools, Platform SDK 34/36, Build-Tools 34.0.0/35.0.0
- **Gradle:** 8.14.3 (included via `gradlew` wrapper)

---

## 2. Environment Configuration
Ensure `ANDROID_HOME` is set:
```bash
export ANDROID_HOME=$HOME/android-sdk
export PATH=$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$PATH
```

---

## 3. Web Asset Build
Before packaging the Android container, compile the production React web bundle:
```bash
npm install
npm run build
```
This produces optimized production assets inside `./dist`.

---

## 4. Capacitor Android Sync
Synchronize the compiled assets and Capacitor configuration into the native Android platform:
```bash
npx cap sync android
```

---

## 5. Release APK Compilation & Signing
The release signing configuration in `android/app/build.gradle` is parameterized to prevent committing private keystores into git repositories.

### Release Keystore Setup (Local / CI)
Generate or point to your signing keystore:
```bash
keytool -genkeypair -v -keystore /path/to/aether-release.keystore \
  -alias aether -keyalg RSA -keysize 2048 -validity 10000 \
  -storepass <YOUR_STORE_PASSWORD> -keypass <YOUR_KEY_PASSWORD> \
  -dname "CN=AETHER Systems, OU=ETKIM COP31, O=AETHER ClimateTech, L=Antalya, ST=Antalya, C=TR"
```

Set environment variables:
```bash
export AETHER_KEYSTORE_PATH=/path/to/aether-release.keystore
export AETHER_KEYSTORE_PASSWORD=<YOUR_STORE_PASSWORD>
export AETHER_KEY_ALIAS=aether
export AETHER_KEY_PASSWORD=<YOUR_KEY_PASSWORD>
```

### Build Command
Compile the signed release APK:
```bash
cd android
./gradlew assembleRelease
```

The compiled release package is located at:
`android/app/build/outputs/apk/release/app-release.apk`

And staged for delivery at:
`release/AETHER-Android-v1.0.0.apk`

---

## 6. Verification with apkanalyzer
Verify that the output APK satisfies all requirements:
```bash
apkanalyzer manifest application-id release/AETHER-Android-v1.0.0.apk
# Output: com.aether.cop31

apkanalyzer manifest version-name release/AETHER-Android-v1.0.0.apk
# Output: 1.0.0

apkanalyzer manifest permissions release/AETHER-Android-v1.0.0.apk
# Output: android.permission.INTERNET, android.permission.ACCESS_NETWORK_STATE
```

---

## 7. Installation on Android Devices
Connect your device via USB with Developer Mode & USB Debugging enabled:
```bash
adb install -r release/AETHER-Android-v1.0.0.apk
```
Or transfer `AETHER-Android-v1.0.0.apk` directly to your phone and install via Android Package Installer.
