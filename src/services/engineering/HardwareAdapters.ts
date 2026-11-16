/**
 * AETHER Hardware Adapter Abstraction Layer (HAL)
 * Connectors for Modbus RTU (RS485), Modbus TCP, Smart Meter REST API, and WebSockets.
 * Hardware Status: HARDWARE_READY_UNVERIFIED_PHYSICALLY
 */

import { ModbusEngine, ModbusDeviceProfile, HardwareReadinessStatus } from './ModbusEngine';

export interface DeviceConnectionConfig {
  deviceId: string;
  name: string;
  category: 'SMART_METER' | 'CT_CLAMP' | 'WATER_FLOW_METER' | 'ENVIRONMENTAL_SENSOR';
  interfaceType: 'RS485_MODBUS_RTU' | 'ETHERNET_MODBUS_TCP' | 'REST_API' | 'WEBSOCKET';
  endpoint: string; // e.g. '/dev/ttyUSB0:9600:8N1' or 'http://192.168.1.150/api/meter'
  readIntervalMs: number;
  readinessStatus: HardwareReadinessStatus;
  lastReading?: Record<string, any>;
  lastSeenAt?: string;
}

export class HardwareAdapters {
  private static registeredDevices: DeviceConnectionConfig[] = [
    {
      deviceId: 'dev_grid_meter_01',
      name: 'Main Grid Incomer (3-Phase Schneider iEM3000)',
      category: 'SMART_METER',
      interfaceType: 'ETHERNET_MODBUS_TCP',
      endpoint: '192.168.1.100:502',
      readIntervalMs: 1000,
      readinessStatus: 'HARDWARE_READY_UNVERIFIED_PHYSICALLY',
      lastSeenAt: new Date().toISOString(),
      lastReading: { voltageL1: 230.2, currentL1: 14.2, activePowerKw: 42.5, frequencyHz: 50.01 },
    },
    {
      deviceId: 'dev_ct_hvac_02',
      name: 'HVAC Chiller Loop Rogowski CT Clamps',
      category: 'CT_CLAMP',
      interfaceType: 'RS485_MODBUS_RTU',
      endpoint: '/dev/ttyUSB0:19200:8E1',
      readIntervalMs: 1000,
      readinessStatus: 'HARDWARE_READY_UNVERIFIED_PHYSICALLY',
      lastSeenAt: new Date().toISOString(),
      lastReading: { currentA: 28.4, activePowerKw: 18.2, thdCurrentPercent: 2.8 },
    },
    {
      deviceId: 'dev_flow_aqua_03',
      name: 'Main Domestic Water Ultrasonic Flowmeter',
      category: 'WATER_FLOW_METER',
      interfaceType: 'RS485_MODBUS_RTU',
      endpoint: '/dev/ttyUSB1:9600:8N1',
      readIntervalMs: 2000,
      readinessStatus: 'HARDWARE_READY_UNVERIFIED_PHYSICALLY',
      lastSeenAt: new Date().toISOString(),
      lastReading: { flowRateM3h: 3.45, totalVolumeM3: 1420.8, pressureBar: 4.2 },
    },
    {
      deviceId: 'dev_sensor_atmos_04',
      name: 'Atmos Ambient Weather & Solar Radiation Station',
      category: 'ENVIRONMENTAL_SENSOR',
      interfaceType: 'REST_API',
      endpoint: 'http://192.168.1.180/api/v1/weather',
      readIntervalMs: 5000,
      readinessStatus: 'HARDWARE_READY_UNVERIFIED_PHYSICALLY',
      lastSeenAt: new Date().toISOString(),
      lastReading: { outdoorTempC: 22.4, humidityPercent: 54.0, solarIrradianceWm2: 680 },
    },
  ];

  public static getDevices(): DeviceConnectionConfig[] {
    return [...this.registeredDevices];
  }

  public static addDevice(device: DeviceConnectionConfig): void {
    this.registeredDevices.push(device);
  }

  public static updateDeviceStatus(deviceId: string, status: HardwareReadinessStatus): boolean {
    const dev = this.registeredDevices.find(d => d.deviceId === deviceId);
    if (!dev) return false;
    dev.readinessStatus = status;
    dev.lastSeenAt = new Date().toISOString();
    return true;
  }
}
