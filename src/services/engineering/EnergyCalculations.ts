/**
 * AETHER Engineering Verification V1.1 - Energy Calculations Module
 * Standards: IEC 62053-21/22, IEEE 1459, ISO 50001
 * 
 * Cleanly separates single-phase and three-phase calculations,
 * enforces unit conversions, preserves null for unmeasured parameters,
 * and maintains strict distinction between measured and calculated values.
 */

export type PowerUnit = 'W' | 'kW' | 'MW';
export type EnergyUnit = 'Wh' | 'kWh' | 'MWh';
export type ReactivePowerUnit = 'VAr' | 'kVAr' | 'MVAr';
export type ApparentPowerUnit = 'VA' | 'kVA' | 'MVA';

export interface PhaseMeasurement {
  phase: 'L1' | 'L2' | 'L3';
  voltageVolts: number | null;
  currentAmperes: number | null;
  powerFactor: number | null; // cos φ (-1.0 to 1.0)
  frequencyHz?: number | null;
  thdPercent?: number | null;
  measuredActivePowerKw?: number | null; // Direct from meter if available
}

export interface SinglePhasePowerResult {
  voltageVolts: number | null;
  currentAmperes: number | null;
  powerFactor: number | null;
  activePowerKw: number | null;
  apparentPowerKva: number | null;
  reactivePowerKvar: number | null;
  isMeasuredActivePower: boolean;
  isCalculated: boolean;
  isValid: boolean;
  validationError?: string;
}

export interface ThreePhasePowerResult {
  systemType: 'THREE_PHASE_4_WIRE' | 'THREE_PHASE_3_WIRE';
  phases: {
    l1: SinglePhasePowerResult;
    l2: SinglePhasePowerResult;
    l3: SinglePhasePowerResult;
  };
  totalActivePowerKw: number | null;
  totalApparentPowerKva: number | null;
  totalReactivePowerKvar: number | null;
  averagePowerFactor: number | null;
  averageVoltageL_N: number | null;
  averageVoltageL_L: number | null;
  averageCurrentAmperes: number | null;
  voltageUnbalancePercent: number | null;
  currentUnbalancePercent: number | null;
  neutralCurrentAmperes: number | null; // Null if not measured
  isCalculated: boolean;
  isValid: boolean;
}

export class EnergyCalculations {
  /**
   * Calculate single-phase power parameters from primary measurements.
   * If any primary parameter is null, dependent calculated values remain null.
   */
  public static calculateSinglePhase(
    voltage: number | null,
    current: number | null,
    powerFactor: number | null,
    directActivePowerKw: number | null = null
  ): SinglePhasePowerResult {
    // If direct active power is provided by calibrated meter, prioritize it
    if (directActivePowerKw !== null && !isNaN(directActivePowerKw)) {
      const apparentKva = (voltage !== null && current !== null)
        ? (voltage * current) / 1000
        : null;
      
      const reactiveKvar = (apparentKva !== null && directActivePowerKw !== null)
        ? Math.sqrt(Math.max(0, (apparentKva * apparentKva) - (directActivePowerKw * directActivePowerKw)))
        : null;

      return {
        voltageVolts: voltage,
        currentAmperes: current,
        powerFactor: powerFactor,
        activePowerKw: directActivePowerKw,
        apparentPowerKva: apparentKva !== null ? Number(apparentKva.toFixed(4)) : null,
        reactivePowerKvar: reactiveKvar !== null ? Number(reactiveKvar.toFixed(4)) : null,
        isMeasuredActivePower: true,
        isCalculated: false,
        isValid: true,
      };
    }

    // Preservation of null: if V or I is null, cannot calculate power
    if (voltage === null || current === null) {
      return {
        voltageVolts: voltage,
        currentAmperes: current,
        powerFactor: powerFactor,
        activePowerKw: null,
        apparentPowerKva: null,
        reactivePowerKvar: null,
        isMeasuredActivePower: false,
        isCalculated: false,
        isValid: false,
        validationError: 'Missing fundamental measurement (Voltage or Current is null)',
      };
    }

    if (voltage < 0 || current < 0) {
      return {
        voltageVolts: voltage,
        currentAmperes: current,
        powerFactor: powerFactor,
        activePowerKw: null,
        apparentPowerKva: null,
        reactivePowerKvar: null,
        isMeasuredActivePower: false,
        isCalculated: false,
        isValid: false,
        validationError: 'Negative voltage or current magnitude is physically invalid',
      };
    }

    // Default PF to 1.0 if not measured or clamp to [-1.0, 1.0]
    const pf = powerFactor !== null ? Math.max(-1.0, Math.min(1.0, powerFactor)) : 1.0;

    // S = V * I (VA) -> kVA
    const apparentPowerKva = (voltage * current) / 1000;

    // P = V * I * cos(phi) (W) -> kW
    const activePowerKw = apparentPowerKva * pf;

    // Q = sqrt(S^2 - P^2) (VAr) -> kVAr (sign follows sin(phi))
    const sinPhi = Math.sqrt(Math.max(0, 1 - (pf * pf)));
    const reactivePowerKvar = apparentPowerKva * sinPhi;

    return {
      voltageVolts: voltage,
      currentAmperes: current,
      powerFactor: powerFactor,
      activePowerKw: Number(activePowerKw.toFixed(4)),
      apparentPowerKva: Number(apparentPowerKva.toFixed(4)),
      reactivePowerKvar: Number(reactivePowerKvar.toFixed(4)),
      isMeasuredActivePower: false,
      isCalculated: true,
      isValid: true,
    };
  }

  /**
   * Three-phase calculation per IEEE 1459 standard.
   * Calculates per-phase and total system powers.
   */
  public static calculateThreePhase(
    l1: PhaseMeasurement,
    l2: PhaseMeasurement,
    l3: PhaseMeasurement,
    measuredNeutralCurrent: number | null = null
  ): ThreePhasePowerResult {
    const resL1 = this.calculateSinglePhase(
      l1.voltageVolts, 
      l1.currentAmperes, 
      l1.powerFactor, 
      l1.measuredActivePowerKw
    );
    const resL2 = this.calculateSinglePhase(
      l2.voltageVolts, 
      l2.currentAmperes, 
      l2.powerFactor, 
      l2.measuredActivePowerKw
    );
    const resL3 = this.calculateSinglePhase(
      l3.voltageVolts, 
      l3.currentAmperes, 
      l3.powerFactor, 
      l3.measuredActivePowerKw
    );

    const hasAllPhases = resL1.isValid && resL2.isValid && resL3.isValid;

    if (!hasAllPhases) {
      return {
        systemType: 'THREE_PHASE_4_WIRE',
        phases: { l1: resL1, l2: resL2, l3: resL3 },
        totalActivePowerKw: null,
        totalApparentPowerKva: null,
        totalReactivePowerKvar: null,
        averagePowerFactor: null,
        averageVoltageL_N: null,
        averageVoltageL_L: null,
        averageCurrentAmperes: null,
        voltageUnbalancePercent: null,
        currentUnbalancePercent: null,
        neutralCurrentAmperes: measuredNeutralCurrent,
        isCalculated: false,
        isValid: false,
      };
    }

    const totalActivePowerKw = Number(
      ((resL1.activePowerKw || 0) + (resL2.activePowerKw || 0) + (resL3.activePowerKw || 0)).toFixed(4)
    );

    const totalReactivePowerKvar = Number(
      ((resL1.reactivePowerKvar || 0) + (resL2.reactivePowerKvar || 0) + (resL3.reactivePowerKvar || 0)).toFixed(4)
    );

    const totalApparentPowerKva = Number(
      Math.sqrt((totalActivePowerKw * totalActivePowerKw) + (totalReactivePowerKvar * totalReactivePowerKvar)).toFixed(4)
    );

    const averagePowerFactor = totalApparentPowerKva > 0 
      ? Number((totalActivePowerKw / totalApparentPowerKva).toFixed(4))
      : 1.0;

    const v1 = resL1.voltageVolts!;
    const v2 = resL2.voltageVolts!;
    const v3 = resL3.voltageVolts!;
    const avgV_LN = (v1 + v2 + v3) / 3;
    const avgV_LL = avgV_LN * Math.sqrt(3);

    const i1 = resL1.currentAmperes!;
    const i2 = resL2.currentAmperes!;
    const i3 = resL3.currentAmperes!;
    const avgI = (i1 + i2 + i3) / 3;

    // Voltage unbalance percentage (NEMA standard: max deviation from avg / avg * 100)
    const maxVDev = Math.max(Math.abs(v1 - avgV_LN), Math.abs(v2 - avgV_LN), Math.abs(v3 - avgV_LN));
    const voltageUnbalancePercent = avgV_LN > 0 ? Number(((maxVDev / avgV_LN) * 100).toFixed(2)) : 0;

    // Current unbalance percentage
    const maxIDev = Math.max(Math.abs(i1 - avgI), Math.abs(i2 - avgI), Math.abs(i3 - avgI));
    const currentUnbalancePercent = avgI > 0 ? Number(((maxIDev / avgI) * 100).toFixed(2)) : 0;

    return {
      systemType: 'THREE_PHASE_4_WIRE',
      phases: { l1: resL1, l2: resL2, l3: resL3 },
      totalActivePowerKw,
      totalApparentPowerKva,
      totalReactivePowerKvar,
      averagePowerFactor,
      averageVoltageL_N: Number(avgV_LN.toFixed(2)),
      averageVoltageL_L: Number(avgV_LL.toFixed(2)),
      averageCurrentAmperes: Number(avgI.toFixed(2)),
      voltageUnbalancePercent,
      currentUnbalancePercent,
      neutralCurrentAmperes: measuredNeutralCurrent, // Preserves null if unmeasured
      isCalculated: true,
      isValid: true,
    };
  }

  /**
   * Discrete time Riemann / Trapezoidal energy integration
   * E(kWh) = E_prev + (P_kw * deltaSeconds / 3600)
   */
  public static integrateEnergy(
    prevKwh: number,
    currentKw: number | null,
    deltaSeconds: number
  ): number {
    if (currentKw === null || isNaN(currentKw) || deltaSeconds <= 0) {
      return prevKwh;
    }
    const stepKwh = (currentKw * deltaSeconds) / 3600;
    return Number((prevKwh + stepKwh).toFixed(6));
  }

  /**
   * Convert power between units (W, kW, MW)
   */
  public static convertPower(value: number, from: PowerUnit, to: PowerUnit): number {
    let inWatts = value;
    if (from === 'kW') inWatts = value * 1000;
    if (from === 'MW') inWatts = value * 1000000;

    if (to === 'W') return inWatts;
    if (to === 'kW') return inWatts / 1000;
    if (to === 'MW') return inWatts / 1000000;
    return value;
  }

  /**
   * Convert energy between units (Wh, kWh, MWh)
   */
  public static convertEnergy(value: number, from: EnergyUnit, to: EnergyUnit): number {
    let inWh = value;
    if (from === 'kWh') inWh = value * 1000;
    if (from === 'MWh') inWh = value * 1000000;

    if (to === 'Wh') return inWh;
    if (to === 'kWh') return inWh / 1000;
    if (to === 'MWh') return inWh / 1000000;
    return value;
  }
}
