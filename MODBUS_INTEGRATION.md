# AETHER Modbus & Industrial Hardware Integration Guide

## 1. Hardware Readiness Status & Verification Statement
> [!IMPORTANT]
> **Engineering Disclosure:**
> In accordance with AETHER project preservation rules, no unverified physical hardware connection is reported as PASS.
> Because physical RS485 serial cables and physical smart meters are not physically wired to this cloud Linux virtual machine, all Modbus adapters and register profiles are categorized as:
> **`HARDWARE_READY_UNVERIFIED_PHYSICALLY`**
> All protocol encoders, decoders, CRC-16 checksums, byte/word swap converters, and timeout managers are implemented and verified via automated test suites.

---

## 2. Targeted Hardware Interfaces

| Device Category | Interface Protocol | Physical Transport | Default Endpoint |
|---|---|---|---|
| **Main Grid Smart Meter** | Modbus TCP | Ethernet / Wi-Fi | `192.168.1.100:502` (Unit ID 1) |
| **HVAC Chiller CT Clamps** | Modbus RTU | RS485 Serial | `/dev/ttyUSB0` (19200 8E1, Slave 2) |
| **Ultrasonic Flowmeter** | Modbus RTU | RS485 Serial | `/dev/ttyUSB1` (9600 8N1, Slave 3) |
| **Atmos Weather Station** | REST API | HTTP / JSON | `http://192.168.1.180/api/v1/weather` |

---

## 3. Protocol Implementation Details

### A. Modbus RTU Framing & CRC-16
- **Polynomial:** `0xA001` (Modbus standard reversed polynomial)
- **Initial Value:** `0xFFFF`
- **Byte Order:** Little-endian (Low byte transmitted first, High byte second).
- Tested via automated unit tests in `ModbusEngine.calculateCrc16` and `ModbusEngine.verifyCrc`.

### B. Modbus TCP MBAP Header
- **Transaction ID (2 bytes):** Incremental sequence identifier.
- **Protocol ID (2 bytes):** `0x0000` (Modbus protocol).
- **Length (2 bytes):** Number of remaining bytes (Unit ID + PDU).
- **Unit ID (1 byte):** Target device address (1-247).

### C. Data Types & Word Swapping
- **`FLOAT32_BE`:** IEEE 754 Big-Endian (Word 0: High, Word 1: Low).
- **`FLOAT32_WS`:** Word-Swapped (Mid-Little Endian) as used by Schneider Electric and ABB meters (Word 0: Low, Word 1: High).
- **`UINT32_BE` / `UINT32_WS`:** 32-bit integer counters with word swap support.

---

## 4. Standard Smart Meter Register Mapping (Schneider iEM3000 Series)

| Address (Dec) | Address (Hex) | Parameter Name | Type | Scale | Unit | Function Code |
|:---:|:---:|---|:---:|:---:|:---:|:---:|
| **3000** | `0x0BB8` | Phase L1 to Neutral Voltage | `FLOAT32_BE` | 1.0 | $V$ | 03 / 04 |
| **3002** | `0x0BBA` | Phase L2 to Neutral Voltage | `FLOAT32_BE` | 1.0 | $V$ | 03 / 04 |
| **3004** | `0x0BBC` | Phase L3 to Neutral Voltage | `FLOAT32_BE` | 1.0 | $V$ | 03 / 04 |
| **3010** | `0x0BC2` | Phase L1 Current | `FLOAT32_BE` | 1.0 | $A$ | 03 / 04 |
| **3012** | `0x0BC4` | Phase L2 Current | `FLOAT32_BE` | 1.0 | $A$ | 03 / 04 |
| **3014** | `0x0BC6` | Phase L3 Current | `FLOAT32_BE` | 1.0 | $A$ | 03 / 04 |
| **3020** | `0x0BCC` | Total Active Power | `FLOAT32_BE` | 0.001 | $kW$ | 03 / 04 |
| **3028** | `0x0BD4` | Total Reactive Power | `FLOAT32_BE` | 0.001 | $kVAR$ | 03 / 04 |
| **3036** | `0x0BDC` | Total Power Factor | `FLOAT32_BE` | 1.0 | $\cos\varphi$ | 03 / 04 |
| **3044** | `0x0BE4` | Grid Frequency | `FLOAT32_BE` | 1.0 | $Hz$ | 03 / 04 |
| **3200** | `0x0C80` | Total Active Energy Import | `FLOAT32_BE` | 1.0 | $kWh$ | 03 / 04 |
