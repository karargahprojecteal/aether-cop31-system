import { describe, it, expect, beforeEach } from 'vitest';
import { SyncManager, SyncQueueItem } from '../src/services/engineering/SyncManager';

describe('AETHER Local-First & Synchronization Suite', () => {
  beforeEach(() => {
    // Reset sync queue
    (SyncManager as any).syncQueue = [];
  });

  it('enqueues offline intervention and configuration actions', async () => {
    const item = await SyncManager.enqueue('INTERVENTION', {
      kwReduction: 18.5,
      subsystem: 'HVAC_VAV_ZONE_1',
      operator: 'Lead Engineer',
    });

    expect(item).toBeDefined();
    expect(['PENDING', 'IN_FLIGHT']).toContain(item.status);
    expect(item.type).toBe('INTERVENTION');
    expect(item.hash).toHaveLength(64);
  });

  it('prevents rapid duplicate action enqueueing (deduplication)', async () => {
    const payload = { kwReduction: 10.0, subsystem: 'LIGHTING' };
    const item1 = await SyncManager.enqueue('INTERVENTION', payload);
    const item2 = await SyncManager.enqueue('INTERVENTION', payload);

    expect(item1.id).toBe(item2.id); // Same item returned, not duplicated
    expect(SyncManager.getQueue().length).toBe(1);
  });

  it('resolves conflicts using Last-Write-Wins (LWW) with timestamps', () => {
    const localConfig = {
      key: 'phantomThresholdKw',
      value: 12.0,
      updatedAt: '2026-11-16T12:00:00Z',
    };
    const remoteConfig = {
      key: 'phantomThresholdKw',
      value: 15.0,
      updatedAt: '2026-11-16T12:05:00Z',
    };

    const resolution = SyncManager.resolveConflict(localConfig, remoteConfig);
    expect(resolution.source).toBe('REMOTE');
    expect(resolution.winner.value).toBe(15.0);
  });

  it('exports SHA-256 signed backup and validates on restore', async () => {
    await SyncManager.enqueue('CONFIG_CHANGE', { threshold: 14.0 });
    const backupJson = await SyncManager.exportBackup('facility_antalya_camp');

    expect(backupJson).toContain('checksumSha256');
    expect(backupJson).toContain('facility_antalya_camp');

    // Restore valid backup
    const restoreResult = await SyncManager.importBackup(backupJson);
    expect(restoreResult.success).toBe(true);
    expect(restoreResult.message).toContain('successfully restored');
  });

  it('rejects tampered or corrupted backup packages', async () => {
    const validBackup = await SyncManager.exportBackup('facility_01');
    const parsed = JSON.parse(validBackup);
    
    // Maliciously tamper with configuration payload without updating checksum
    parsed.facilityId = 'HACKED_FACILITY_ID';
    const tamperedJson = JSON.stringify(parsed);

    const restoreResult = await SyncManager.importBackup(tamperedJson);
    expect(restoreResult.success).toBe(false);
    expect(restoreResult.message).toContain('Integrity check failed');
  });

  it('exports telemetry data to RFC 4180 compliant CSV', () => {
    const sampleData = [
      { time: '14:00', powerKw: 45.2, baselineKw: 58.0, savedKw: 12.8 },
      { time: '14:01', powerKw: 44.9, baselineKw: 58.0, savedKw: 13.1 },
    ];
    const csv = SyncManager.exportToCsv(sampleData);
    expect(csv).toContain('time,powerKw,baselineKw,savedKw');
    expect(csv).toContain('"14:00",45.2,58,12.8');
    expect(csv).toContain('"14:01",44.9,58,13.1');
  });
});
