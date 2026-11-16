import React, { useState } from 'react';
import { 
  Settings as SettingsIcon, 
  Shield, 
  Sliders, 
  Database, 
  Download, 
  Upload, 
  RefreshCw, 
  FileText, 
  Trash2,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { RBACManager, UserRole } from '../../services/engineering/RBACManager';
import { AnomalySavingsEngine } from '../../services/engineering/AnomalySavingsEngine';
import { SyncManager } from '../../services/engineering/SyncManager';

export const SettingsView: React.FC = () => {
  const [currentRole, setCurrentRole] = useState<UserRole>(RBACManager.getSession().role);
  const [thresholds, setThresholds] = useState(AnomalySavingsEngine.getThresholds());
  const [auditLogs, setAuditLogs] = useState(RBACManager.getAuditLogs());
  const [statusMsg, setStatusMsg] = useState<{ text: string; isError?: boolean } | null>(null);
  const [backupJsonInput, setBackupJsonInput] = useState('');

  const handleRoleChange = (role: UserRole) => {
    RBACManager.setSession({
      userId: `usr_${role.toLowerCase()}`,
      username: `AETHER ${role} User`,
      role,
    });
    setCurrentRole(role);
    setStatusMsg({ text: `Aktif rol '${role}' olarak değiştirildi.` });
    setAuditLogs(RBACManager.getAuditLogs());
  };

  const handleSaveThresholds = () => {
    if (!RBACManager.enforce('EDIT_THRESHOLDS', 'CONFIG_THRESHOLDS')) {
      setStatusMsg({ text: 'Yetkisiz İşlem: Eşikleri sadece Engineer ve Admin değiştirebilir!', isError: true });
      return;
    }
    AnomalySavingsEngine.updateThresholds(thresholds);
    setStatusMsg({ text: 'Eşik değerleri başarıyla güncellendi.' });
    setAuditLogs(RBACManager.getAuditLogs());
  };

  const handleExportBackup = async () => {
    if (!RBACManager.enforce('BACKUP_RESTORE', 'SYSTEM_BACKUP')) {
      setStatusMsg({ text: 'Yetkisiz İşlem: Yedeklemeyi sadece Admin alabilir!', isError: true });
      return;
    }
    const backupJson = await SyncManager.exportBackup();
    
    // Trigger download
    const blob = new Blob([backupJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AETHER_Backup_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);

    setStatusMsg({ text: 'SHA-256 imzalı tam sistem yedeği dışa aktarıldı.' });
    setAuditLogs(RBACManager.getAuditLogs());
  };

  const handleImportBackup = async () => {
    if (!RBACManager.enforce('BACKUP_RESTORE', 'SYSTEM_RESTORE')) {
      setStatusMsg({ text: 'Yetkisiz İşlem: Geri yüklemeyi sadece Admin yapabilir!', isError: true });
      return;
    }
    if (!backupJsonInput.trim()) {
      setStatusMsg({ text: 'Lütfen geçerli yedek JSON içeriğini yapıştırın.', isError: true });
      return;
    }

    const res = await SyncManager.importBackup(backupJsonInput);
    setStatusMsg({ text: res.message, isError: !res.success });
    setAuditLogs(RBACManager.getAuditLogs());
  };

  return (
    <div className="space-y-6">
      {/* Başlık */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/70 border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <SettingsIcon className="w-5 h-5 text-cyan-400" />
            <h2 className="text-lg font-bold text-white tracking-wide">AETHER Sistem & Güvenlik Ayarları (V1.1)</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            RBAC yetkilendirme, yapılandırılabilir anomali eşikleri, yedekleme ve denetim kayıtları
          </p>
        </div>

        {statusMsg && (
          <div className={`px-4 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-2 ${
            statusMsg.isError ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
          }`}>
            {statusMsg.isError ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>{statusMsg.text}</span>
          </div>
        )}
      </div>

      {/* RBAC Rol Seçici & Yetki Matrisi */}
      <div className="p-5 rounded-2xl bg-slate-900/50 border border-slate-800 space-y-4">
        <h3 className="text-sm font-mono font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
          <Shield className="w-4 h-4 text-cyan-400" />
          Rol Tabanlı Erişim Denetimi (RBAC Matrix)
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
          {(['Viewer', 'Operator', 'Engineer', 'Admin'] as UserRole[]).map((role) => (
            <button
              key={role}
              onClick={() => handleRoleChange(role)}
              className={`p-3.5 rounded-xl border text-center transition cursor-pointer ${
                currentRole === role
                  ? 'bg-cyan-950/60 border-cyan-500 text-white font-bold shadow-[0_0_15px_rgba(6,182,212,0.2)]'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <div className="font-bold text-sm">{role}</div>
              <div className="text-[10px] text-slate-500 mt-1">
                {role === 'Viewer' && 'Sadece Okuma'}
                {role === 'Operator' && 'Müdahale & Senaryo'}
                {role === 'Engineer' && 'Eşik & Kalibrasyon'}
                {role === 'Admin' && 'Tam Sistem Yetkisi'}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Yapılandırılabilir Anomali Eşikleri */}
      <div className="p-5 rounded-2xl bg-slate-900/50 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-mono font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
            <Sliders className="w-4 h-4 text-cyan-400" />
            Yapılandırılabilir Anomali & Tasarruf Eşikleri
          </h3>
          <button
            onClick={handleSaveThresholds}
            className="px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-xs font-bold transition cursor-pointer"
          >
            Değişiklikleri Kaydet
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs font-mono">
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
            <label className="text-slate-400 block mb-1">Hayalet Yük Eşiği (kW)</label>
            <input
              type="number"
              value={thresholds.phantomLoadThresholdKw}
              onChange={(e) => setThresholds({ ...thresholds, phantomLoadThresholdKw: parseFloat(e.target.value) || 0 })}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
            <label className="text-slate-400 block mb-1">Gerilim Sapma Toleransı (%)</label>
            <input
              type="number"
              value={thresholds.voltageDeviationTolerancePercent}
              onChange={(e) => setThresholds({ ...thresholds, voltageDeviationTolerancePercent: parseFloat(e.target.value) || 0 })}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
            <label className="text-slate-400 block mb-1">Frekans Toleransı (±Hz)</label>
            <input
              type="number"
              step="0.05"
              value={thresholds.frequencyToleranceHz}
              onChange={(e) => setThresholds({ ...thresholds, frequencyToleranceHz: parseFloat(e.target.value) || 0 })}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
            <label className="text-slate-400 block mb-1">Min. Güç Faktörü (cos φ)</label>
            <input
              type="number"
              step="0.02"
              value={thresholds.minPowerFactor}
              onChange={(e) => setThresholds({ ...thresholds, minPowerFactor: parseFloat(e.target.value) || 0 })}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-bold"
            />
          </div>
        </div>
      </div>

      {/* Yedekleme & Geri Yükleme (SHA-256 İmzalı) */}
      <div className="p-5 rounded-2xl bg-slate-900/50 border border-slate-800 space-y-4">
        <h3 className="text-sm font-mono font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
          <Database className="w-4 h-4 text-cyan-400" />
          Local-First Yedekleme ve SHA-256 Doğrulamalı Geri Yükleme
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="text-xs font-mono text-slate-300 font-bold">Sistem Yedeğini Dışa Aktar</div>
            <p className="text-xs text-slate-400">
              Tüm konfigürasyonu, yerel senkronizasyon kuyruğunu ve denetim loglarını SHA-256 kontrol toplamıyla dışa aktarır.
            </p>
            <button
              onClick={handleExportBackup}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 font-mono text-xs font-bold flex items-center gap-2 transition cursor-pointer"
            >
              <Download className="w-4 h-4" /> JSON Yedeği İndir
            </button>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="text-xs font-mono text-slate-300 font-bold">Yedekten Geri Yükle (Admin)</div>
            <textarea
              placeholder="Yedek JSON metnini buraya yapıştırın..."
              value={backupJsonInput}
              onChange={(e) => setBackupJsonInput(e.target.value)}
              className="w-full h-16 bg-slate-900 border border-slate-800 rounded-lg p-2 text-[11px] font-mono text-slate-300 focus:outline-none focus:border-cyan-500"
            />
            <button
              onClick={handleImportBackup}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-300 font-mono text-xs font-bold flex items-center gap-2 transition cursor-pointer"
            >
              <Upload className="w-4 h-4" /> Doğrula ve Geri Yükle
            </button>
          </div>
        </div>
      </div>

      {/* Güvenli Denetim (Audit) Kayıtları */}
      <div className="p-5 rounded-2xl bg-slate-900/50 border border-slate-800 space-y-4">
        <h3 className="text-sm font-mono font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
          <FileText className="w-4 h-4 text-cyan-400" />
          Kritik İşlem Denetim Kayıtları (Audit Trail)
        </h3>

        <div className="max-h-48 overflow-y-auto space-y-2">
          {auditLogs.slice(0, 10).map((log) => (
            <div key={log.id} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-[11px] font-mono flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                  log.status === 'SUCCESS' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                }`}>
                  {log.status}
                </span>
                <span className="text-slate-400">{log.role}:</span>
                <span className="text-white">{log.action}</span>
                <span className="text-slate-500 truncate max-w-xs">{log.details}</span>
              </div>
              <span className="text-slate-500">{new Date(log.timestamp).toLocaleTimeString('tr-TR')}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
