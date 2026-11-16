import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('AETHER Android Mobile & Architecture Verification', () => {
  const rootDir = path.resolve(__dirname, '..');

  it('verifies capacitor.config.ts matches AETHER application specifications', () => {
    const configPath = path.join(rootDir, 'capacitor.config.ts');
    expect(fs.existsSync(configPath)).toBe(true);
    const content = fs.readFileSync(configPath, 'utf8');
    expect(content).toContain("appId: 'com.aether.cop31'");
    expect(content).toContain("appName: 'AETHER'");
    expect(content).toContain("webDir: 'dist'");
    expect(content).toContain('#080c14'); // Dark command center theme
  });

  it('verifies AndroidManifest.xml contains proper package, activity, and permissions', () => {
    const manifestPath = path.join(rootDir, 'android/app/src/main/AndroidManifest.xml');
    expect(fs.existsSync(manifestPath)).toBe(true);
    const manifestContent = fs.readFileSync(manifestPath, 'utf8');
    expect(manifestContent).toContain('android.permission.INTERNET');
    expect(manifestContent).toContain('android.permission.ACCESS_NETWORK_STATE');
    expect(manifestContent).toContain('.MainActivity');
    expect(manifestContent).toContain('@string/app_name');
  });

  it('verifies strings.xml contains AETHER app name and package ID', () => {
    const stringsPath = path.join(rootDir, 'android/app/src/main/res/values/strings.xml');
    expect(fs.existsSync(stringsPath)).toBe(true);
    const stringsContent = fs.readFileSync(stringsPath, 'utf8');
    expect(stringsContent).toContain('<string name="app_name">AETHER</string>');
    expect(stringsContent).toContain('<string name="package_name">com.aether.cop31</string>');
  });

  it('verifies custom AETHER launcher mipmap icons exist for all screen densities', () => {
    const densities = ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi'];
    for (const d of densities) {
      const square = path.join(rootDir, `android/app/src/main/res/mipmap-${d}/ic_launcher.png`);
      const round = path.join(rootDir, `android/app/src/main/res/mipmap-${d}/ic_launcher_round.png`);
      const fg = path.join(rootDir, `android/app/src/main/res/mipmap-${d}/ic_launcher_foreground.png`);
      expect(fs.existsSync(square), `Missing square icon in ${d}`).toBe(true);
      expect(fs.existsSync(round), `Missing round icon in ${d}`).toBe(true);
      expect(fs.existsSync(fg), `Missing foreground icon in ${d}`).toBe(true);
      expect(fs.statSync(square).size).toBeGreaterThan(100);
    }
  });

  it('verifies web production assets are synced into android asset bundle', () => {
    const indexHtmlPath = path.join(rootDir, 'android/app/src/main/assets/public/index.html');
    expect(fs.existsSync(indexHtmlPath)).toBe(true);
    const htmlContent = fs.readFileSync(indexHtmlPath, 'utf8');
    expect(htmlContent).toContain('AETHER');
  });

  it('verifies all 10 core modules exist in source structure', () => {
    const modules = [
      'src/components/modules/HubView.tsx',
      'src/components/modules/EnergyView.tsx',
      'src/components/modules/AquaView.tsx',
      'src/components/modules/AtmosView.tsx',
      'src/components/modules/AnalyticsView.tsx',
      'src/components/modules/DevicesView.tsx',
      'src/components/modules/SettingsView.tsx',
      'src/components/dashboard/MetricGrid.tsx', // Overview
      'src/components/ai-engine/DecisionDeck.tsx', // Core
      'src/components/cop31-report/COP31AuditView.tsx', // Reports
    ];

    for (const m of modules) {
      const fullPath = path.join(rootDir, m);
      expect(fs.existsSync(fullPath), `Module missing: ${m}`).toBe(true);
    }
  });
});
