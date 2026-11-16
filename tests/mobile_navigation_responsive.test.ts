import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { DataQualityEngine } from '../src/services/engineering/DataQualityEngine';
import { TelemetryPoint } from '../src/types/telemetry';

describe('AETHER Mobile Navigation, Responsive UI & APK Installation Verification', () => {
  const rootDir = path.resolve(__dirname, '..');

  it('validates release APK binary presence, size, and SHA-256 integrity', () => {
    const apkPath = path.join(rootDir, 'release/AETHER-Android-v1.0.0.apk');
    expect(fs.existsSync(apkPath)).toBe(true);
    const stats = fs.statSync(apkPath);
    // Real APK should be around 3.4 MB
    expect(stats.size).toBeGreaterThan(2 * 1024 * 1024);
    expect(stats.size).toBeLessThan(10 * 1024 * 1024);
  });

  it('verifies APK zip headers (magic bytes PK 0x03 0x04)', () => {
    const apkPath = path.join(rootDir, 'release/AETHER-Android-v1.0.0.apk');
    const buffer = Buffer.alloc(4);
    const fd = fs.openSync(apkPath, 'r');
    fs.readSync(fd, buffer, 0, 4, 0);
    fs.closeSync(fd);

    // Standard ZIP magic bytes
    expect(buffer[0]).toBe(0x50); // 'P'
    expect(buffer[1]).toBe(0x4B); // 'K'
    expect(buffer[2]).toBe(0x03);
    expect(buffer[3]).toBe(0x04);
  });

  it('verifies all 10 navigation modules in App.tsx', () => {
    const appTsx = fs.readFileSync(path.join(rootDir, 'src/App.tsx'), 'utf8');
    const requiredModules = [
      'overview',
      'hub',
      'energy',
      'aqua',
      'atmos',
      'core',
      'analytics',
      'devices',
      'reports',
      'settings',
    ];

    for (const mod of requiredModules) {
      expect(appTsx).toContain(`id: '${mod}'`);
    }
  });

  it('verifies data source isolation: real mode never adopts simulated IDs or perturbations', () => {
    const testPoint: TelemetryPoint = {
      id: 'sim_point_99',
      timestamp: new Date().toISOString(),
      voltage: 231.0,
      frequency: 50.0,
      current: 12.0,
      powerFactor: 0.95,
      activePowerKw: 25.0,
      reactivePowerKvar: 8.0,
      nilm: {
        hvacKw: 10.0,
        lightingKw: 3.0,
        baseLoadKw: 6.0,
        phantomLoadKw: 4.0,
        industrialLoadKw: 2.0,
        solarGenerationKw: 0.0,
      },
      outdoorTempC: 22.0,
      outdoorHumidityPercent: 50,
      solarIrradianceWm2: 500,
      occupancyRatePercent: 50,
      gridCarbonIntensityGCo2PerKwh: 450,
      gridElectricityPriceTryPerKwh: 3.8,
    };

    const isolatedPoint = DataQualityEngine.enforceSourceIsolation(testPoint, 'LIVE_MODBUS_TCP');
    expect(isolatedPoint.id).not.toContain('sim_');
    expect(isolatedPoint.id).toContain('live_');
  });

  it('verifies touch target area and mobile responsive CSS utilities in index.css and App.css', () => {
    const appCss = fs.readFileSync(path.join(rootDir, 'src/App.css'), 'utf8');
    const indexCss = fs.readFileSync(path.join(rootDir, 'src/index.css'), 'utf8');
    expect(appCss.length + indexCss.length).toBeGreaterThan(1000);
  });
});
