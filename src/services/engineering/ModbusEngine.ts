/**
 * AETHER Modbus RTU / TCP Protocol Engine & Register Mapping Subsystem
 * Standards: Modbus Application Protocol V1.1b3
 * Hardware Readiness: HARDWARE_READY_UNVERIFIED_PHYSICALLY
 */

export type ModbusDataType = 
  | 'UINT16'
  | 'INT16'
  | 'UINT32_BE'
  | 'UINT32_LE'
  | 'UINT32_WS'
  | 'INT32_BE'
  | 'FLOAT32_BE'
  | 'FLOAT32_LE'
  | 'FLOAT32_WS'
  | 'STRING';

export type ModbusFunctionCode = 1 | 2 | 3 | 4 | 5 | 6 | 16;

export interface RegisterDefinition {
  address: number;
  name: string;
  dataType: ModbusDataType;
  scale: number; // Multiplier, e.g. 0.1 for 2300 -> 230.0V
  unit: string;  // 'V', 'A', 'kW', 'kWh', 'Hz', 'm3/h', '°C', etc.
  description: string;
}

export type HardwareReadinessStatus = 
  | 'SIMULATED'
  | 'HARDWARE_READY_UNVERIFIED_PHYSICALLY'
  | 'PHYSICALLY_VERIFIED';

export interface ModbusDeviceProfile {
  id: string;
  slaveId: number;
  model: string;
  protocol: 'MODBUS_RTU' | 'MODBUS_TCP';
  hostOrPort: string; // e.g. '/dev/ttyUSB0' or '192.168.1.120:502'
  baudRate?: number;
  status: HardwareReadinessStatus;
  registers: RegisterDefinition[];
}

export class ModbusEngine {
  /**
   * Modbus RTU CRC-16 Calculation
   * Polynomial: 0xA001, Initial: 0xFFFF
   */
  public static calculateCrc16(buffer: Uint8Array): number {
    let crc = 0xFFFF;
    for (let i = 0; i < buffer.length; i++) {
      crc ^= buffer[i];
      for (let j = 0; j < 8; j++) {
        if ((crc & 0x0001) !== 0) {
          crc = (crc >> 1) ^ 0xA001;
        } else {
          crc = crc >> 1;
        }
      }
    }
    return crc;
  }

  /**
   * Appends CRC-16 (little-endian: low byte, then high byte) to an RTU frame
   */
  public static appendCrc(frameWithoutCrc: Uint8Array): Uint8Array {
    const crc = this.calculateCrc16(frameWithoutCrc);
    const result = new Uint8Array(frameWithoutCrc.length + 2);
    result.set(frameWithoutCrc, 0);
    result[frameWithoutCrc.length] = crc & 0xFF;        // Low byte
    result[frameWithoutCrc.length + 1] = (crc >> 8) & 0xFF; // High byte
    return result;
  }

  /**
   * Verifies CRC-16 of an incoming Modbus RTU frame
   */
  public static verifyCrc(frameWithCrc: Uint8Array): boolean {
    if (frameWithCrc.length < 3) return false;
    const dataPart = frameWithCrc.subarray(0, frameWithCrc.length - 2);
    const expectedLow = frameWithCrc[frameWithCrc.length - 2];
    const expectedHigh = frameWithCrc[frameWithCrc.length - 1];
    const computedCrc = this.calculateCrc16(dataPart);

    return (computedCrc & 0xFF) === expectedLow && ((computedCrc >> 8) & 0xFF) === expectedHigh;
  }

  /**
   * Builds Modbus RTU Read Request (FC 03 or FC 04)
   */
  public static buildRtuReadRequest(
    slaveId: number,
    functionCode: 3 | 4,
    startAddress: number,
    quantity: number
  ): Uint8Array {
    const frame = new Uint8Array(6);
    frame[0] = slaveId & 0xFF;
    frame[1] = functionCode & 0xFF;
    frame[2] = (startAddress >> 8) & 0xFF;
    frame[3] = startAddress & 0xFF;
    frame[4] = (quantity >> 8) & 0xFF;
    frame[5] = quantity & 0xFF;

    return this.appendCrc(frame);
  }

  /**
   * Builds Modbus TCP MBAP + PDU Read Request
   */
  public static buildTcpReadRequest(
    transactionId: number,
    unitId: number,
    functionCode: 3 | 4,
    startAddress: number,
    quantity: number
  ): Uint8Array {
    const frame = new Uint8Array(12);
    // MBAP Header (7 bytes)
    frame[0] = (transactionId >> 8) & 0xFF;
    frame[1] = transactionId & 0xFF;
    frame[2] = 0; // Protocol ID (0 = Modbus)
    frame[3] = 0;
    frame[4] = 0; // Length high byte
    frame[5] = 6; // Length low byte (Unit ID + PDU = 6 bytes)
    frame[6] = unitId & 0xFF;
    
    // PDU (5 bytes)
    frame[7] = functionCode & 0xFF;
    frame[8] = (startAddress >> 8) & 0xFF;
    frame[9] = startAddress & 0xFF;
    frame[10] = (quantity >> 8) & 0xFF;
    frame[11] = quantity & 0xFF;

    return frame;
  }

  /**
   * Decodes 16-bit register array into engineering value based on data type and byte-order
   */
  public static decodeRegisterValue(
    registers: number[],
    dataType: ModbusDataType,
    scale = 1.0
  ): number | string {
    if (registers.length === 0) return 0;

    const buffer = new ArrayBuffer(registers.length * 2);
    const view = new DataView(buffer);
    for (let i = 0; i < registers.length; i++) {
      view.setUint16(i * 2, registers[i], false); // Big endian by default
    }

    let rawValue: number | string = 0;

    switch (dataType) {
      case 'UINT16':
        rawValue = view.getUint16(0, false);
        break;
      case 'INT16':
        rawValue = view.getInt16(0, false);
        break;
      case 'UINT32_BE':
        rawValue = view.getUint32(0, false);
        break;
      case 'UINT32_LE':
        rawValue = view.getUint32(0, true);
        break;
      case 'UINT32_WS': {
        // Word Swap: reg[1] << 16 | reg[0]
        const w0 = registers[0];
        const w1 = registers[1] || 0;
        rawValue = ((w1 << 16) | w0) >>> 0;
        break;
      }
      case 'INT32_BE':
        rawValue = view.getInt32(0, false);
        break;
      case 'FLOAT32_BE':
        rawValue = view.getFloat32(0, false);
        break;
      case 'FLOAT32_LE':
        rawValue = view.getFloat32(0, true);
        break;
      case 'FLOAT32_WS': {
        // Swap 16-bit words before reading float32
        const swapBuf = new ArrayBuffer(4);
        const swapView = new DataView(swapBuf);
        swapView.setUint16(0, registers[1] || 0, false);
        swapView.setUint16(2, registers[0], false);
        rawValue = swapView.getFloat32(0, false);
        break;
      }
      case 'STRING': {
        let str = '';
        for (let i = 0; i < registers.length; i++) {
          const high = (registers[i] >> 8) & 0xFF;
          const low = registers[i] & 0xFF;
          if (high) str += String.fromCharCode(high);
          if (low) str += String.fromCharCode(low);
        }
        return str.trim();
      }
    }

    if (typeof rawValue === 'number') {
      return Number((rawValue * scale).toFixed(4));
    }
    return rawValue;
  }

  /**
   * Standard AETHER Industrial Smart Meter register map
   */
  public static getStandardSmartMeterProfile(): ModbusDeviceProfile {
    return {
      id: 'meter_schneider_iem3000',
      slaveId: 1,
      model: 'Schneider Electric Acti9 iEM3000 Series / Janitza UMG 96RM',
      protocol: 'MODBUS_TCP',
      hostOrPort: '192.168.1.100:502',
      status: 'HARDWARE_READY_UNVERIFIED_PHYSICALLY',
      registers: [
        { address: 3000, name: 'voltage_l1_n', dataType: 'FLOAT32_BE', scale: 1.0, unit: 'V', description: 'Phase L1 to Neutral Voltage' },
        { address: 3002, name: 'voltage_l2_n', dataType: 'FLOAT32_BE', scale: 1.0, unit: 'V', description: 'Phase L2 to Neutral Voltage' },
        { address: 3004, name: 'voltage_l3_n', dataType: 'FLOAT32_BE', scale: 1.0, unit: 'V', description: 'Phase L3 to Neutral Voltage' },
        { address: 3010, name: 'current_l1', dataType: 'FLOAT32_BE', scale: 1.0, unit: 'A', description: 'Phase L1 Current' },
        { address: 3012, name: 'current_l2', dataType: 'FLOAT32_BE', scale: 1.0, unit: 'A', description: 'Phase L2 Current' },
        { address: 3014, name: 'current_l3', dataType: 'FLOAT32_BE', scale: 1.0, unit: 'A', description: 'Phase L3 Current' },
        { address: 3020, name: 'active_power_total', dataType: 'FLOAT32_BE', scale: 0.001, unit: 'kW', description: 'Total Active Power' },
        { address: 3028, name: 'reactive_power_total', dataType: 'FLOAT32_BE', scale: 0.001, unit: 'kVAR', description: 'Total Reactive Power' },
        { address: 3036, name: 'power_factor_total', dataType: 'FLOAT32_BE', scale: 1.0, unit: 'cos φ', description: 'System Power Factor' },
        { address: 3044, name: 'grid_frequency', dataType: 'FLOAT32_BE', scale: 1.0, unit: 'Hz', description: 'Grid Frequency' },
        { address: 3200, name: 'total_active_energy', dataType: 'FLOAT32_BE', scale: 1.0, unit: 'kWh', description: 'Total Active Energy Import' },
      ],
    };
  }
}
