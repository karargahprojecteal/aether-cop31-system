# AETHER System — Release Notes (v1.0.0 / Engineering Verification V1.1)

**Release Date:** November 2026  
**Target Event:** Antalya COP31 – ETKİM Genç Tekno Girişim Kampı  
**Project Owner:** Aras Demirtaş (Tenzile Erdoğan Anadolu Lisesi – 9/A)  
**Advisor:** Berkan Meral  

---

## 🚀 Key Highlights & Deliverables

### 1. Official Android App (Release v1.0.0)
- **Application ID:** `com.aether.cop31`
- **Application Name:** `AETHER`
- **Binary Deliverable:** `release/AETHER-Android-v1.0.0.apk`
- **SHA-256 Hash:** `d6c9964e1d729f799ad6f3a533226cf010124dd7f27390ae300f58f4d4dfa9c9`
- **Package Size:** 3,399,747 bytes (~3.4 MB)
- **Visual Identity:** Custom high-tech AETHER launcher icons generated across all Android mipmap densities (`mdpi`, `hdpi`, `xhdpi`, `xxhdpi`, `xxxhdpi`).
- **Permissions:** Minimal permissions (`INTERNET`, `ACCESS_NETWORK_STATE`, `VIBRATE`). No invasive system permissions requested.

### 2. Full 10-Module Mobile Command Center
1. **Overview:** Executive command center, live telemetry ticker, interactive power flow chart, NILM breakdown.
2. **Hub:** Ingestion gateway, pipeline health monitoring, throughput rate, SHA-256 integrity checks.
3. **Energy:** IEC 62053 (1-phase) and IEEE 1459 (3-phase) power physics, active/reactive/apparent power, unit conversions, null-preservation.
4. **Aqua:** Ultrasonic water flowmeter integration, daily consumption metrics, hydrophore pump power correlation, phantom leak detection.
5. **Atmos:** Ambient weather fusion, solar irradiance tracking, building thermal mass model, automated pre-cooling and peak shaving strategies.
6. **Core:** Google Gemini 2.5 Decision Engine + Deterministic NILM fallback rule engine, Decision Deck, What-If stress test simulator.
7. **Analytics:** 24-hour load duration curves, hourly phantom load heatmaps, tariff and carbon intensity correlation charts.
8. **Devices:** Registered smart meters, CT clamps, and environmental sensors with Modbus register maps and hardware readiness indicators.
9. **Reports:** COP31 Sustainability Audit, ISO 50001 energy scorecards, IPMVP Option C Verified Savings certificates, CSV/JSON export.
10. **Settings:** RBAC role switcher (`Viewer`, `Operator`, `Engineer`, `Admin`), dynamic anomaly thresholds, offline sync queue manager, SHA-256 verified backup and restore.

### 3. Engineering Verification V1.1
- **Energy Physics:** Distinct 1-phase and 3-phase calculation engines; separation of direct measurements from derived calculations; unmeasured neutral current preserved as `null`.
- **Data Integrity:** Replaced FNV-1a with SHA-256 checksums; implemented sliding-window duplicate packet and anti-replay defense.
- **RBAC Security:** Service-level enforcement of permissions preventing client-side privilege escalation; tamper-evident audit logging.
- **Data Quality:** Three-tier classification (`GOOD`, `DEGRADED`, `BAD`); detection of physical anomalies (negative power without solar, zero voltage with non-zero current); sensor calibration model.
- **Modbus Infrastructure:** Full support for RTU (RS485) with CRC-16 (0xA001), TCP MBAP framing, IEEE 754 Float32 word swapping. Classified as `HARDWARE_READY_UNVERIFIED_PHYSICALLY` due to absence of physical cables in the cloud environment.
- **Local-First Synchronization:** Offline persistent queue with Last-Write-Wins conflict resolution; app restart survival; tamper-evident backup packages.

### 4. Automated Testing
- **41 Tests Total:** 100% PASS rate across all 4 test suites (`engineering_verification`, `local_first_sync`, `android_app_verification`, `mobile_navigation_responsive`).
- Production web bundle and native Android release APK build verified independently.
