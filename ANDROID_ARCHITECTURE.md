# AETHER Android Architecture & Engineering Blueprint (v1.0.0)

## 1. Overview & System Mission
AETHER for Android extends the AETHER COP31 Autonomous Energy & Carbon Neural System into a robust, local-first mobile command center. It operates natively across Android phones and tablets while retaining AETHER's signature dark high-tech visual language (`#080c14`).

The application is built on top of the established Software Foundation V1 (React 19, TypeScript, Tailwind CSS v4, Vite 8) using **Capacitor 8**, avoiding redundant dual-codebase maintenance while offering native Android performance, hardware lifecycle awareness, and offline survivability.

---

## 2. Technical Stack & Core Specifications
- **Application ID:** `com.aether.cop31`
- **Application Name:** `AETHER`
- **Target OS:** Android 7.0+ (API Level 24 - 36, Target SDK 36, Compile SDK 36)
- **Runtime Environment:** OpenJDK 17 LTS / Gradle 8.14.3
- **Hardware Integration:** Capacitor 8 Native Bridge (`@capacitor/app`, `@capacitor/status-bar`, `@capacitor/keyboard`, `@capacitor/preferences`, `@capacitor/haptics`)
- **UI Architecture:** Fully responsive mobile command center with touch targets ($\ge 44\text{ px}$), top status app bar, quick-access pill switcher, and desktop/tablet sidebar.

---

## 3. The 10 Core System Modules

| # | Module | Route/ID | Key Capabilities |
|---|---|---|---|
| 1 | **Overview** | `overview` | Command center metric grid, live telemetry ticker, power flow graph, NILM disaggregation breakdown. |
| 2 | **Hub** | `hub` | Central data ingestion gateway, pipeline health, protocol throughput, SHA-256 integrity status, network latency. |
| 3 | **Energy** | `energy` | IEC 62053 (1-phase) and IEEE 1459 (3-phase) power calculations ($P, Q, S, \cos\varphi$), unit conversions ($W \leftrightarrow kW \leftrightarrow MW$), voltage/current unbalance metrics, null-preservation. |
| 4 | **Aqua** | `aqua` | Ultrasonic water flowmeter integration ($m^3/h$, daily $m^3$), hydrophore pump electrical power correlation ($kWh/m^3$), night phantom leak detection. |
| 5 | **Atmos** | `atmos` | Meteorological fusion ($T_{out}, \text{RH}\%$, solar irradiance $W/m^2$), building thermal inertia model ($145\text{ kWh}$ equivalent), automated pre-cooling & peak shaving strategy. |
| 6 | **Core** | `core` | Google Gemini 2.5 Decision Engine with structured output schemas + Fallback deterministic physics-based NILM rule engine; Decision Deck and What-If scenario stress test panel. |
| 7 | **Analytics** | `analytics` | 24-hour load duration curves, hourly phantom load heatmaps, dynamic electricity tariff vs carbon intensity correlation. |
| 8 | **Devices** | `devices` | Registered industrial equipment (Schneider iEM3000 meter, HVAC Rogowski CT clamps, Ultrasonic flowmeters, Atmos weather station), Modbus register maps, status badges (`HARDWARE_READY_UNVERIFIED_PHYSICALLY`). |
| 9 | **Reports** | `reports` | COP31 Audit Ledger, ISO 50001 compliance scorecards, IPMVP Option C Verified Savings reports, JSON and RFC 4180 CSV export. |
| 10 | **Settings** | `settings` | RBAC role management (`Viewer`, `Operator`, `Engineer`, `Admin`), configurable anomaly thresholds, persistent offline sync queue inspector, tamper-evident backup/restore. |

---

## 4. Mobile Lifecycle & Local-First Offline Strategy
- **Zero Data Loss:** When network connectivity is severed (`window.offline` / `WifiOff`), user interventions and settings updates are enqueued into an offline persistent queue in LocalStorage / Capacitor Preferences.
- **Sync Queue Drainage:** Upon reconnection, `SyncManager.drainQueue()` automatically processes pending items with exponential backoff and deduplication.
- **Conflict Resolution:** Employs timestamp-based Last-Write-Wins (LWW) with client node ID tie-breaking.
- **Data Source Isolation:** Guarantees that simulated data never pollutes live Modbus or REST data streams. Live telemetry points receive `live_` identifiers and reject synthetic perturbations.
