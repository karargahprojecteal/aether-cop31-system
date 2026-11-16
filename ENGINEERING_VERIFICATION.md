# AETHER Engineering Verification Report (V1.1)
**Standards:** IEC 62053-21/22, IEEE 1459, ISO 50001, ISO 50006, IPMVP Option C

---

## 1. Energy Calculation Audit & Physical Validation
In Software Foundation V1.0, power calculations did not fully separate single-phase from three-phase topologies and relied on implicit defaults when parameters were absent. Engineering Verification V1.1 resolves these issues:

1. **Topology Separation:**
   - **Single-Phase:** Calculated per IEC 62053 ($P = V \cdot I \cdot \cos\varphi$, $S = V \cdot I$, $Q = \sqrt{S^2 - P^2}$).
   - **Three-Phase (4-Wire):** Calculated per IEEE 1459. System powers are derived as vector sums of phases ($P_{3\phi} = \sum P_{Li}$, $Q_{3\phi} = \sum Q_{Li}$, $S_{3\phi} = \sqrt{P_{3\phi}^2 + Q_{3\phi}^2}$).
2. **Measurement vs. Calculation Distinction:**
   - Values directly acquired from Class 0.5S meters carry `isMeasuredActivePower: true` and are preserved without artificial re-computation.
   - Values calculated mathematically carry `isCalculated: true`.
3. **Strict Null-Preservation:**
   - Missing or unmeasured parameters (such as neutral current $I_N$ or missing phase voltage) are preserved as `null`. They are never converted to default 0.
4. **Energy Accumulation:**
   - Discrete-time energy integration uses trapezoidal Riemann steps ($\Delta E = P \cdot \Delta t / 3600$).

---

## 2. Telemetry Data Integrity & Anti-Replay Architecture
- **Cryptographic Standard:** Deprecated non-cryptographic hash mechanisms (FNV-1a) in favor of deterministic **SHA-256** checksum verification.
- **Freshness Window:** Rejects packets with timestamps exceeding $5000\text{ ms}$ future drift or older than $60000\text{ ms}$.
- **Replay & Duplicate Detection:** Telemetry packet keys (`deviceId:sequenceNumber:payloadSha256`) are cached in a sliding window cache (500 items). Duplicate transmissions are blocked immediately.

---

## 3. Data Quality Classification Taxonomy

Every telemetry reading is classified into one of three grades:
- **`GOOD`:** Fresh timestamp, fully valid within operational boundaries, zero defects.
- **`DEGRADED`:** Usable for optimization, but contains minor non-critical defects (e.g. slight voltage deviation between 180V–200V or 250V–265V, or frequency drift $\pm 0.3\text{ Hz}$).
- **`BAD`:** Unusable for optimization. Automatically quarantined if:
  - Missing required electrical fields ($V, I, P$ is null/NaN).
  - Negative active power without registered solar export ($P < -0.1\text{ kW}$ and $P_{solar} \le 0.05\text{ kW}$).
  - Non-zero current detected on a de-energized line ($V \le 5\text{ V}$ and $I > 1.0\text{ A}$).
  - Disaggregated NILM load sum exceeds total power by $>35\%$.

---

## 4. Anomaly Thresholds & Verified Savings (IPMVP Option C)
- **Configurable Thresholds:** Replaced hardcoded constants with dynamic thresholds (`phantomLoadThresholdKw`, `voltageDeviationTolerancePercent`, `frequencyToleranceHz`, `minPowerFactor`).
- **Estimated vs. Verified Savings:**
  - *Estimated Savings ($kW, kWh$):* Instantaneous algorithmic delta vs. unmanaged simulated baseline.
  - *Verified Savings ($kWh, kg\text{ }CO_2e, \text{TL}$):* IPMVP Option C regression-normalized savings factoring degree days and occupancy rates, reporting uncertainty fractions ($\pm 3.8\%$).

---

## 5. Test Suite Verification Summary
All 41 automated tests in the test suite pass:
- **`tests/engineering_verification.test.ts`:** 24/24 PASS
- **`tests/local_first_sync.test.ts`:** 6/6 PASS
- **`tests/android_app_verification.test.ts`:** 6/6 PASS
- **`tests/mobile_navigation_responsive.test.ts`:** 5/5 PASS
- **Total:** 41 PASS, 0 FAIL (Runtime: 671ms).
