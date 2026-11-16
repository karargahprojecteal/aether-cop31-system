# AETHER Android APK Installation Guide

## File Information
- **File Name:** `AETHER-Android-v1.0.0.apk`
- **Location:** `./release/AETHER-Android-v1.0.0.apk`
- **SHA-256 Checksum:** `d6c9964e1d729f799ad6f3a533226cf010124dd7f27390ae300f58f4d4dfa9c9`

---

## Method 1: Installation via Android Debug Bridge (ADB)
Recommended for development, testing, and jury demo setups.

1. Enable **Developer Options** and **USB Debugging** on your Android device:
   - Settings > About Phone > Tap "Build Number" 7 times.
   - Settings > System > Developer Options > Enable "USB Debugging".
2. Connect your device via USB cable.
3. Open terminal and run:
   ```bash
   adb install -r release/AETHER-Android-v1.0.0.apk
   ```
4. Once completed, AETHER will appear in your app drawer with its custom dark neon icon.

---

## Method 2: Direct Device Installation (Sideloading)
1. Transfer `AETHER-Android-v1.0.0.apk` to your Android device via USB, Google Drive, WhatsApp, or Bluetooth.
2. Tap the APK file on your device (using "Files" or any file manager).
3. If prompted, allow "Install unknown apps" for your file manager or browser.
4. Tap **Install**, then **Open**.

---

## Integrity Verification (Optional)
Before installing, verify that the APK has not been altered:
```bash
sha256sum release/AETHER-Android-v1.0.0.apk
# Expected output:
# d6c9964e1d729f799ad6f3a533226cf010124dd7f27390ae300f58f4d4dfa9c9  release/AETHER-Android-v1.0.0.apk
```
