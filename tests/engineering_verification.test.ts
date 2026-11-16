import { describe, it, expect, beforeEach } from 'vitest';
import { EnergyCalculations } from '../src/services/engineering/EnergyCalculations';
import { DataIntegrityService, TelemetryPacketHeader } from '../src/services/engineering/DataIntegrity';
import { RBACManager } from '../src/services/engineering/RBACManager';
import { DataQualityEngine, CalibrationMetadata } from '../src/services/engineering/DataQualityEngine';
import { AnomalySavingsEngine } from '../src/services/engineering/AnomalySavingsEngine';
import { ModbusEngine } from '../src/services/engineering/ModbusEngine';
import { TelemetryPoint } from '../src/types/telemetry';

describe('AETHER Engineering Verification V1.1 Suite', () => {

  // ==========================================
  // 1. ENERGY CALCULATIONS (1-PHASE & 3-PHASE)
  // ==========================================
  describe('Energy Calculations & Power Physics', () => {
    it('calculates single-phase active, apparent, and reactive power accurately', () => {
      // 230V, 10A, cos phi = 0.8
      const res = EnergyCalculations.calculateSinglePhase(230, 10, 0.8);
      expect(res.isValid).toBe(true);
      expect(res.isCalculated).toBe(true);
      expect(res.isMeasuredActivePower).toBe(false);
      expect(res.apparentPowerKva).toBe(2.3); // (230 * 10) / 1000
      expect(res.activePowerKw).toBe(1.84);  // 2.3 * 0.8
      expect(res.reactivePowerKvar).toBeCloseTo(1.38, 2); // 2.3 * 0.6
    });

    it('preserves null when fundamental measurements are absent', () => {
      const res = EnergyCalculations.calculateSinglePhase(null, 10, 0.95);
      expect(res.isValid).toBe(false);
      expect(res.activePowerKw).toBeNull();
      expect(res.apparentPowerKva).toBeNull();
      expect(res.reactivePowerKvar).toBeNull();
    });

    it('prioritizes direct calibrated active power measurement if provided', () => {
      const res = EnergyCalculations.calculateSinglePhase(230, 10, 0.85, 2.15);
      expect(res.isValid).toBe(true);
      expect(res.isMeasuredActivePower).toBe(true);
      expect(res.isCalculated).toBe(false);
      expect(res.activePowerKw).toBe(2.15);
    });

    it('calculates 3-phase system powers and unbalance rates per IEEE 1459', () => {
      const l1 = { phase: 'L1' as const, voltageVolts: 230, currentAmperes: 10, powerFactor: 0.9 };
      const l2 = { phase: 'L2' as const, voltageVolts: 228, currentAmperes: 10.5, powerFactor: 0.92 };
      const l3 = { phase: 'L3' as const, voltageVolts: 232, currentAmperes: 9.8, powerFactor: 0.88 };

      const res = EnergyCalculations.calculateThreePhase(l1, l2, l3, null);
      expect(res.isValid).toBe(true);
      expect(res.totalActivePowerKw).toBeGreaterThan(6.0);
      expect(res.averageVoltageL_N).toBe(230);
      expect(res.averageVoltageL_L).toBeCloseTo(230 * Math.sqrt(3), 1);
      // Neutral current must stay null when unmeasured
      expect(res.neutralCurrentAmperes).toBeNull();
      expect(res.voltageUnbalancePercent).toBeLessThan(2.0);
    });

    it('integrates energy accurately across time steps (Riemann trapezoidal)', () => {
      const prevKwh = 100.0;
      const powerKw = 36.0;
      // 10 seconds step: 36 kW * 10s / 3600 = 0.1 kWh
      const nextKwh = EnergyCalculations.integrateEnergy(prevKwh, powerKw, 10);
      expect(nextKwh).toBe(100.1);
    });

    it('performs unit conversions without rounding errors', () => {
      expect(EnergyCalculations.convertPower(1500, 'W', 'kW')).toBe(1.5);
      expect(EnergyCalculations.convertPower(2.5, 'MW', 'kW')).toBe(2500);
      expect(EnergyCalculations.convertEnergy(2500, 'Wh', 'kWh')).toBe(2.5);
      expect(EnergyCalculations.convertEnergy(3.2, 'MWh', 'kWh')).toBe(3200);
    });
  });

  // ==========================================
  // 2. DATA INTEGRITY & ANTI-REPLAY DEFENSE
  // ==========================================
  describe('Data Integrity & Checksum Verification', () => {
    beforeEach(() => {
      DataIntegrityService.resetCache();
    });

    it('computes deterministic SHA-256 hash', async () => {
      const payload = JSON.stringify({ device: 'meter_01', power: 45.2 });
      const hash1 = await DataIntegrityService.computeSha256(payload);
      const hash2 = await DataIntegrityService.computeSha256(payload);
      expect(hash1).toHaveLength(64);
      expect(hash1).toBe(hash2);
    });

    it('detects duplicate telemetry packets (Replay attack prevention)', async () => {
      const header: TelemetryPacketHeader = {
        deviceId: 'meter_schneider_01',
        sourceType: 'REAL',
        sequenceNumber: 1042,
        timestamp: new Date().toISOString(),
      };
      const payload = '{"v": 230.1, "i": 12.4}';

      const firstValidation = await DataIntegrityService.validatePacket(header, payload);
      expect(firstValidation.isValid).toBe(true);
      expect(firstValidation.isDuplicate).toBe(false);

      // Same packet replayed
      const secondValidation = await DataIntegrityService.validatePacket(header, payload);
      expect(secondValidation.isValid).toBe(false);
      expect(secondValidation.isDuplicate).toBe(true);
      expect(secondValidation.errorMessage).toContain('Duplicate packet detected');
    });

    it('rejects packets with invalid or stale timestamps', async () => {
      const staleTime = new Date(Date.now() - 120000).toISOString(); // 2 minutes old
      const header: TelemetryPacketHeader = {
        deviceId: 'meter_01',
        sourceType: 'REAL',
        sequenceNumber: 1,
        timestamp: staleTime,
      };

      const res = await DataIntegrityService.validatePacket(header, '{"v": 230}');
      expect(res.isValid).toBe(false);
      expect(res.isFresh).toBe(false);
      expect(res.errorMessage).toContain('stale');
    });
  });

  // ==========================================
  // 3. RBAC & AUDIT LOG ENFORCEMENT
  // ==========================================
  describe('Role-Based Access Control & Tampering Prevention', () => {
    it('restricts Viewer role to read-only actions', () => {
      RBACManager.setSession({ userId: 'u1', username: 'Observer', role: 'Viewer' });
      expect(RBACManager.hasPermission('VIEW_TELEMETRY')).toBe(true);
      expect(RBACManager.hasPermission('VIEW_REPORTS')).toBe(true);
      expect(RBACManager.hasPermission('TRIGGER_INTERVENTION')).toBe(false);
      expect(RBACManager.hasPermission('EDIT_THRESHOLDS')).toBe(false);
      expect(RBACManager.hasPermission('BACKUP_RESTORE')).toBe(false);
    });

    it('allows Operator to trigger interventions but prohibits config & admin actions', () => {
      RBACManager.setSession({ userId: 'u2', username: 'Operator 1', role: 'Operator' });
      expect(RBACManager.hasPermission('TRIGGER_INTERVENTION')).toBe(true);
      expect(RBACManager.hasPermission('SWITCH_SCENARIO')).toBe(true);
      expect(RBACManager.hasPermission('EDIT_THRESHOLDS')).toBe(false);
      expect(RBACManager.hasPermission('BACKUP_RESTORE')).toBe(false);
    });

    it('allows Engineer to calibrate and edit thresholds but prohibits user administration', () => {
      RBACManager.setSession({ userId: 'u3', username: 'Lead Engineer', role: 'Engineer' });
      expect(RBACManager.hasPermission('EDIT_THRESHOLDS')).toBe(true);
      expect(RBACManager.hasPermission('CALIBRATE_SENSORS')).toBe(true);
      expect(RBACManager.hasPermission('CONFIGURE_MODBUS')).toBe(true);
      expect(RBACManager.hasPermission('MANAGE_USERS')).toBe(false);
      expect(RBACManager.hasPermission('BACKUP_RESTORE')).toBe(false);
    });

    it('records tamper-evident audit logs on access enforcement', () => {
      RBACManager.setSession({ userId: 'u1', username: 'Observer', role: 'Viewer' });
      const allowed = RBACManager.enforce('SYSTEM_RESET', 'ROOT');
      expect(allowed).toBe(false);

      const logs = RBACManager.getAuditLogs();
      const lastLog = logs[0];
      expect(lastLog.action).toBe('SYSTEM_RESET');
      expect(lastLog.status).toBe('DENIED');
      expect(lastLog.role).toBe('Viewer');
    });
  });

  // ==========================================
  // 4. DATA QUALITY & PHYSICAL BOUNDS
  // ==========================================
  describe('Data Quality Classification & Physical Validation', () => {
    const validPoint: TelemetryPoint = {
      id: 'pt_101',
      timestamp: new Date().toISOString(),
      voltage: 230.5,
      frequency: 50.02,
      current: 15.2,
      powerFactor: 0.94,
      activePowerKw: 35.2,
      reactivePowerKvar: 12.8,
      nilm: {
        hvacKw: 15.0,
        lightingKw: 4.2,
        baseLoadKw: 8.0,
        phantomLoadKw: 5.0,
        industrialLoadKw: 3.0,
        solarGenerationKw: 10.0,
      },
      outdoorTempC: 22.0,
      outdoorHumidityPercent: 50,
      solarIrradianceWm2: 600,
      occupancyRatePercent: 65,
      gridCarbonIntensityGCo2PerKwh: 450,
      gridElectricityPriceTryPerKwh: 3.8,
    };

    it('grades nominal telemetry readings as GOOD', () => {
      const assessment = DataQualityEngine.assessQuality(validPoint);
      expect(assessment.grade).toBe('GOOD');
      expect(assessment.isUsableForOptimization).toBe(true);
      expect(assessment.defects).toHaveLength(0);
    });

    it('identifies physically impossible negative power without solar as BAD', () => {
      const invalidPoint: TelemetryPoint = {
        ...validPoint,
        activePowerKw: -12.5,
        nilm: { ...validPoint.nilm, solarGenerationKw: 0.0 }, // No solar export
      };
      const assessment = DataQualityEngine.assessQuality(invalidPoint);
      expect(assessment.grade).toBe('BAD');
      expect(assessment.defects).toContain('NEGATIVE_POWER_ANOMALY');
    });

    it('identifies non-zero current with 0 voltage line as BAD', () => {
      const deadLineCurrent: TelemetryPoint = {
        ...validPoint,
        voltage: 0.0,
        current: 18.5,
      };
      const assessment = DataQualityEngine.assessQuality(deadLineCurrent);
      expect(assessment.grade).toBe('BAD');
      expect(assessment.defects).toContain('ZERO_VOLTAGE_CURRENT_ANOMALY');
    });

    it('grades out-of-spec voltage deviation as DEGRADED', () => {
      const sagPoint: TelemetryPoint = {
        ...validPoint,
        voltage: 172.0, // Below 180V min limit
      };
      const assessment = DataQualityEngine.assessQuality(sagPoint);
      expect(assessment.grade).toBe('DEGRADED');
      expect(assessment.defects).toContain('OUT_OF_ELECTRICAL_BOUNDS');
    });

    it('applies registered sensor calibration offsets and multipliers', () => {
      const cal: CalibrationMetadata = {
        sensorId: 'meter_main_grid',
        voltageOffset: -1.5,
        voltageMultiplier: 1.01,
        currentOffset: 0.2,
        currentMultiplier: 1.0,
        lastCalibratedAt: '2026-11-01T00:00:00Z',
        calibrationCertificateId: 'CAL-TR-2026-8841',
        calibratedBy: 'TÜBİTAK UME Certified Lab',
      };
      DataQualityEngine.registerCalibration(cal);

      const calibrated = DataQualityEngine.applyCalibration(validPoint);
      // (230.5 * 1.01) - 1.5 = 232.805 - 1.5 = 231.31
      expect(calibrated.voltage).toBe(231.31);
      expect(calibrated.current).toBe(15.4);
    });
  });

  // ==========================================
  // 5. ANOMALY THRESHOLDS & VERIFIED SAVINGS
  // ==========================================
  describe('Anomaly Detection & IPMVP Verified Savings', () => {
    it('detects phantom load threshold violations with configurable limits', () => {
      AnomalySavingsEngine.updateThresholds({ phantomLoadThresholdKw: 8.0 });
      const res = AnomalySavingsEngine.detectAnomalies({
        activePowerKw: 40.0,
        voltage: 230.0,
        frequency: 50.0,
        powerFactor: 0.95,
        phantomLoadKw: 11.4, // Exceeds 8.0 kW
      });
      expect(res.hasAnomaly).toBe(true);
      expect(res.alerts[0]).toContain('Hayalet Tüketim Eşiği Aşıldı');
    });

    it('strictly separates instantaneous estimated savings from IPMVP Option C verified savings', () => {
      const report = AnomalySavingsEngine.computeSavingsReport({
        instantEstimatedSavingKw: 14.5,
        cumulativeActualKwh: 320.0,
        cumulativeBaselineKwh: 400.0,
        gridCarbonIntensity: 480,
        gridPriceTry: 4.2,
        usableDataRatio: 0.99,
      });

      expect(report.isVerified).toBe(true);
      expect(report.estimatedSavingsKw).toBe(14.5);
      expect(report.estimatedSavingsKwhToday).toBe(80.0); // 400 - 320
      // Verified savings apply normalization weather/occupancy adjustment
      expect(report.verifiedSavingsKwhToday).toBeLessThanOrEqual(report.estimatedSavingsKwhToday);
      expect(report.measurementQuality.uncertaintyFractionPercent).toBe(3.8);
      expect(report.baselinePeriod.baselineModelType).toBe('IPMVP_OPTION_C_REGRESSION');
    });
  });

  // ==========================================
  // 6. MODBUS PROTOCOL & REGISTER ENGINES
  // ==========================================
  describe('Modbus RTU / TCP Engine & Register Decoding', () => {
    it('computes accurate Modbus CRC-16 (polynomial 0xA001)', () => {
      // Standard Modbus test frame: [0x01, 0x03, 0x00, 0x00, 0x00, 0x0A]
      const frame = new Uint8Array([0x01, 0x03, 0x00, 0x00, 0x00, 0x0A]);
      const crc = ModbusEngine.calculateCrc16(frame);
      // CRC-16 of this standard frame is 0xCDC5
      expect(crc).toBe(0xCDC5);

      const withCrc = ModbusEngine.appendCrc(frame);
      expect(withCrc).toHaveLength(8);
      expect(ModbusEngine.verifyCrc(withCrc)).toBe(true);
    });

    it('decodes IEEE 754 FLOAT32 with word swap and scaling', () => {
      // 230.5f in IEEE 754 hex: 0x43668000
      // Word 0 = 0x4366, Word 1 = 0x8000
      const regBe = [0x4366, 0x8000];
      const decodedBe = ModbusEngine.decodeRegisterValue(regBe, 'FLOAT32_BE', 1.0);
      expect(decodedBe).toBeCloseTo(230.5, 1);

      // Word-swapped: Word 0 = 0x8000, Word 1 = 0x4366
      const regWs = [0x8000, 0x4366];
      const decodedWs = ModbusEngine.decodeRegisterValue(regWs, 'FLOAT32_WS', 1.0);
      expect(decodedWs).toBeCloseTo(230.5, 1);
    });

    it('builds valid Modbus TCP MBAP read request', () => {
      const tcpFrame = ModbusEngine.buildTcpReadRequest(1001, 1, 3, 3000, 10);
      expect(tcpFrame).toHaveLength(12);
      expect(tcpFrame[0]).toBe((1001 >> 8) & 0xFF);
      expect(tcpFrame[1]).toBe(1001 & 0xFF);
      expect(tcpFrame[6]).toBe(1); // Unit ID
      expect(tcpFrame[7]).toBe(3); // Function Code
    });

    it('reports hardware readiness status as HARDWARE_READY_UNVERIFIED_PHYSICALLY', () => {
      const profile = ModbusEngine.getStandardSmartMeterProfile();
      expect(profile.status).toBe('HARDWARE_READY_UNVERIFIED_PHYSICALLY');
      expect(profile.registers.length).toBeGreaterThan(5);
    });
  });
});
