import React, { useState } from 'react';
import { useTelemetry } from '../../context/TelemetryContext';
import { 
  Network, 
  Cpu, 
  ShieldCheck, 
  HardDrive, 
  Radio, 
  CheckCircle2, 
  AlertTriangle,
  RefreshCw,
  Server
} from 'lucide-react';
import { SyncManager } from '../../services/engineering/SyncManager';

export const HubView: React.FC = () => {
  const { metrics, mode, providerStatus } = useTelemetry();
  const [syncStatus, setSyncStatus] = useState<string>('Boşta');
  const pendingCount = SyncManager.getPendingCount();

  const handleDrainQueue = async () => {
    setSyncStatus('Senkronize ediliyor...');
    const res = await SyncManager.drainQueue();
    setSyncStatus(`${res.processed} paket işlendi, ${res.remaining} kuyrukta.`);
  };

  const isLive = mode.startsWith('LIVE_');
  const isStreaming = providerStatus.connected;

  return (
    <div className="space-y-6">
      {/* Başlık ve Durum */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/70 border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Network className="w-5 h-5 text-cyan-400" />
            <h2 className="text-lg font-bold text-white tracking-wide">AETHER Ingestion Gateway (Hub)</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Merkezi telemetri köprüsü, veri bütünlüğü denetimi ve yerel kuyruk yönetimi
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className={`px-3 py-1 rounded-full text-xs font-mono font-bold border ${
            isLive 
              ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/40' 
              : 'bg-amber-500/10 text-amber-300 border-amber-500/40'
          }`}>
            {isLive ? 'GERÇEK VERİ AKIŞI' : 'SİMÜLASYON / EĞİTİM MODU'}
          </span>
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono bg-cyan-950/60 border border-cyan-800 text-cyan-300">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            {isStreaming ? '1.0 Hz STREAM' : 'DURAKLATILDI'}
          </span>
        </div>
      </div>

      {/* Ağ & Veri Bütünlüğü Metrik Kartları */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
            <span>VERİ KAYNAĞI</span>
            <Radio className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-sm font-bold text-white mt-2 truncate">{mode}</div>
          <div className="text-[11px] text-slate-500 mt-1">İzolasyon Kuralı: AKTİF</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
            <span>BÜTÜNLÜK METODU</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-sm font-bold text-emerald-300 mt-2">SHA-256 Checksum</div>
          <div className="text-[11px] text-slate-500 mt-1">Tekrarlanan Paket Önleme: AKTİF</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
            <span>YEREL KUYRUK (OFFLINE)</span>
            <HardDrive className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-sm font-bold text-white mt-2">{pendingCount} Bekleyen Paket</div>
          <div className="text-[11px] text-slate-500 mt-1">Yerel Depolama: Korunuyor</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
            <span>ŞEBEKE FREKANS STABİLİTESİ</span>
            <Cpu className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-sm font-bold text-cyan-300 mt-2">%{metrics.frequencyStabilityPercent}</div>
          <div className="text-[11px] text-slate-500 mt-1">50.00 Hz Nominal Eşleşme</div>
        </div>
      </div>

      {/* Gateway Boru Hattı Akış Şeması */}
      <div className="p-5 rounded-2xl bg-slate-900/50 border border-slate-800 space-y-4">
        <h3 className="text-sm font-mono font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
          <Server className="w-4 h-4 text-cyan-400" />
          AETHER Veri Akış Boru Hattı Durumu
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs font-mono">
          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
            <div className="text-slate-400 font-semibold mb-1">1. Katman: Toplama</div>
            <div className="text-slate-300">Modbus TCP / RTU / REST</div>
            <div className="text-[10px] text-emerald-400 mt-2 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> Donanım Hazır
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
            <div className="text-slate-400 font-semibold mb-1">2. Katman: Bütünlük & Doğrulama</div>
            <div className="text-slate-300">SHA-256, Freshness, Anti-Replay</div>
            <div className="text-[10px] text-emerald-400 mt-2 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> Doğrulandı V1.1
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
            <div className="text-slate-400 font-semibold mb-1">3. Katman: Fizik & NILM</div>
            <div className="text-slate-300">Hayalet Yük & Frekans Ayrıştırma</div>
            <div className="text-[10px] text-emerald-400 mt-2 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> 1-Phase / 3-Phase Ayrık
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
            <div className="text-slate-400 font-semibold mb-1">4. Katman: Yerel Kuyruk & Çıkış</div>
            <div className="text-slate-300">Local-First IndexedDB Sync</div>
            <div className="text-[10px] text-cyan-400 mt-2 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> Kuyruk Kalıcı
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-400">
            Durum: <span className="text-slate-200 font-mono">{syncStatus}</span>
          </div>
          <button
            onClick={handleDrainQueue}
            className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-xs font-bold flex items-center gap-2 transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Senkronizasyon Kuyruğunu Boşalt
          </button>
        </div>
      </div>
    </div>
  );
};
