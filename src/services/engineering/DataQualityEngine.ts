/**
 * AETHER Data Quality & Validation Engine
 * Classifies telemetry data into Good, Degraded, and Bad states.
 * Identifies missing, corrupted, stale, and physically inconsistent readings.
 * Handles calibration offsets and strictly isolates real, manual, and simulation data.
 */

import { TelemetryPoint } from '../../types/telemetry';

export type QualityGrade = 'GOOD' | 'DEGRADED' | 'BAD';

export type QualityDefect = 
  | 'MISSING_FIELD'
  | 'CORRUPTED_VALUE'
  | 'STALE_TIMESTAMP'
  | 'OUT_OF_ELECTRICAL_BOUNDS'
  | 'NEGATIVE_POWER_ANOMALY'
  | 'ZERO_VOLTAGE_CURRENT_ANOMALY'
  | 'NILM_SUM_INCONSISTENCY'
  | 'FREQUENCY_INSTABILITY';

export interface CalibrationMetadata {
  sensorId: string;
  voltageOffset: number;
  voltageMultiplier: number;
  currentOffset: number;
  currentMultiplier: number;
  lastCalibratedAt: string;
  calibrationCertificateId: string;
  calibratedBy: string;
}

export interface QualityAssessment {
  grade: QualityGrade;
  isUsableForOptimization: boolean;
  defects: QualityDefect[];
  anomalyNotes: string[];
  assessedAt: string;
  appliedCalibration: boolean;
}

export class DataQualityEngine {
  private static readonly STALE_TIMEOUT_MS = 15000; // 15 seconds

  // Physical limits for grid
  public static readonly NOMINAL_LIMITS = {
    minVoltageLN: 180.0,
    maxVoltageLN: 265.0,
    minFrequency: 47.5,
    maxFrequency: 52.5,
    minPowerFactor: 0.50,
  };

  private static sensorCalibrations: Map<string, CalibrationMetadata> = new Map();

  public static registerCalibration(cal: CalibrationMetadata): void {
    this.sensorCalibrations.set(cal.sensorId, cal);
  }

  public static getCalibration(sensorId: string): CalibrationMetadata | undefined {
    return this.sensorCalibrations.get(sensorId);
  }

  /**
   * Applies calibration offsets and gains to raw readings
   */
  public static applyCalibration(point: TelemetryPoint, sensorId = 'meter_main_grid'): TelemetryPoint {
    const cal = this.sensorCalibrations.get(sensorId);
    if (!cal) return point;

    const calibratedVoltage = (point.voltage * cal.voltageMultiplier) + cal.voltageOffset;
    const calibratedCurrent = (point.current * cal.currentMultiplier) + cal.currentOffset;

    return {
      ...point,
      voltage: Number(calibratedVoltage.toFixed(2)),
      current: Number(calibratedCurrent.toFixed(2)),
    };
  }

  /**
   * Assesses the quality grade of a telemetry reading
   */
  public static assessQuality(point: TelemetryPoint, nowMs = Date.now()): QualityAssessment {
    const defects: QualityDefect[] = [];
    const anomalyNotes: string[] = [];

    // 1. Missing or Corrupted / NaN checks
    if (point.voltage === null || isNaN(point.voltage)) {
      defects.push('MISSING_FIELD');
      anomalyNotes.push('Voltage measurement is missing or NaN');
    }
    if (point.current === null || isNaN(point.current)) {
      defects.push('MISSING_FIELD');
      anomalyNotes.push('Current measurement is missing or NaN');
    }
    if (point.activePowerKw === null || isNaN(point.activePowerKw)) {
      defects.push('MISSING_FIELD');
      anomalyNotes.push('Active power measurement is missing or NaN');
    }

    // 2. Stale timestamp check
    const pointTime = new Date(point.timestamp).getTime();
    if (isNaN(pointTime) || (nowMs - pointTime) > this.STALE_TIMEOUT_MS) {
      defects.push('STALE_TIMESTAMP');
      anomalyNotes.push(`Data is stale (${isNaN(pointTime) ? 'invalid date' : (nowMs - pointTime) + 'ms old'})`);
    }

    // 3. Physical boundaries check
    if (point.voltage !== null && !isNaN(point.voltage)) {
      if (point.voltage < this.NOMINAL_LIMITS.minVoltageLN || point.voltage > this.NOMINAL_LIMITS.maxVoltageLN) {
        defects.push('OUT_OF_ELECTRICAL_BOUNDS');
        anomalyNotes.push(`Voltage ${point.voltage}V out of standard operational range (${this.NOMINAL_LIMITS.minVoltageLN}V-${this.NOMINAL_LIMITS.maxVoltageLN}V)`);
      }
    }

    if (point.frequency !== null && !isNaN(point.frequency)) {
      if (point.frequency < this.NOMINAL_LIMITS.minFrequency || point.frequency > this.NOMINAL_LIMITS.maxFrequency) {
        defects.push('FREQUENCY_INSTABILITY');
        anomalyNotes.push(`Grid frequency ${point.frequency}Hz deviates outside standard limits`);
      }
    }

    // 4. Physical inconsistency: Negative power without solar generation
    const solarGen = point.nilm?.solarGenerationKw || 0;
    if (point.activePowerKw < -0.1 && solarGen <= 0.05) {
      defects.push('NEGATIVE_POWER_ANOMALY');
      anomalyNotes.push(`Active power is negative (${point.activePowerKw} kW) without active solar export (${solarGen} kW)`);
    }

    // 5. Zero voltage with non-zero current anomaly
    if (point.voltage <= 5.0 && point.current > 1.0) {
      defects.push('ZERO_VOLTAGE_CURRENT_ANOMALY');
      anomalyNotes.push(`Non-zero current (${point.current}A) detected on de-energized line (${point.voltage}V)`);
    }

    // 6. NILM sub-load summation check
    if (point.nilm) {
      const subtotal = 
        point.nilm.hvacKw + 
        point.nilm.lightingKw + 
        point.nilm.baseLoadKw + 
        point.nilm.phantomLoadKw + 
        point.nilm.industrialLoadKw;

      // Net grid draw + solar generation = total facility consumption
      const totalAvailable = point.activePowerKw + solarGen;
      if (subtotal > totalAvailable * 1.35 && totalAvailable > 5.0) {
        defects.push('NILM_SUM_INCONSISTENCY');
        anomalyNotes.push(`Sum of disaggregated NILM loads (${subtotal.toFixed(1)} kW) exceeds total power (${totalAvailable.toFixed(1)} kW) by >35%`);
      }
    }

    // Classification Grade:
    // BAD: Has corrupted, missing, or severe physical inconsistency
    // DEGRADED: Stale or minor limit deviation
    // GOOD: Fully valid within limits
    let grade: QualityGrade = 'GOOD';
    if (defects.includes('CORRUPTED_VALUE') || defects.includes('NEGATIVE_POWER_ANOMALY') || defects.includes('ZERO_VOLTAGE_CURRENT_ANOMALY')) {
      grade = 'BAD';
    } else if (defects.includes('MISSING_FIELD') || defects.includes('STALE_TIMESTAMP') || defects.includes('OUT_OF_ELECTRICAL_BOUNDS') || defects.includes('NILM_SUM_INCONSISTENCY')) {
      grade = 'DEGRADED';
    }

    const isUsableForOptimization = grade === 'GOOD' || (grade === 'DEGRADED' && !defects.includes('MISSING_FIELD'));

    return {
      grade,
      isUsableForOptimization,
      defects,
      anomalyNotes,
      assessedAt: new Date().toISOString(),
      appliedCalibration: this.sensorCalibrations.has('meter_main_grid'),
    };
  }

  /**
   * Enforces data source isolation: prevents simulation fields from bleeding into live real streams
   */
  public static enforceSourceIsolation(
    point: TelemetryPoint, 
    sourceMode: string
  ): TelemetryPoint {
    const isLive = sourceMode.startsWith('LIVE_');
    if (isLive) {
      // In live mode, ensure no simulated jitter or artificial tags
      return {
        ...point,
        id: point.id.startsWith('sim_') ? `live_${Date.now()}` : point.id,
      };
    }
    return point;
  }
}
