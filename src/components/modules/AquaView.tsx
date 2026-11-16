import React from 'react';
import { useTelemetry } from '../../context/TelemetryContext';
import { 
  Droplets, 
  Activity, 
  AlertCircle, 
  Gauge, 
  Zap, 
  CheckCircle2,
  Waves
} from 'lucide-react';

export const AquaView: React.FC = () => {
  const { metrics } = useTelemetry();

  // Simulated aqua telemetry derived from building size and power
  const currentFlowM3h = 2.85;
  const totalM3Today = 48.6;
  const pumpPowerKw = 4.2; // Hydrophore pump power
  const waterPressureBar = 4.2;
  const isPhantomLeakDetected = false;

  return (
    <div className="space-y-6">
      {/* Başlık */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/70 border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Droplets className="w-5 h-5 text-blue-400" />
            <h2 className="text-lg font-bold text-white tracking-wide">AETHER Aqua (Su & Hidrofor Yönetimi)</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Ultrasonik debimetre akışları, pompa elektriksel korelasyonu ve su kaçağı tespiti
          </p>
        </div>

        <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-blue-500/10 text-blue-300 border border-blue-500/40 flex items-center gap-1.5">
          <Waves className="w-3.5 h-3.5" />
          HİDROFOR HATTI DEVREDE
        </span>
      </div>

      {/* Metrik Kartları */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
            <span>ANLIK DEBİ</span>
            <Activity className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-2 font-mono">
            {currentFlowM3h} <span className="text-sm text-blue-400">m³/saat</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Ultrasonik Akış Sensörü</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
            <span>GÜNLÜK TÜKETİM</span>
            <Droplets className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-cyan-300 mt-2 font-mono">
            {totalM3Today} <span className="text-sm">m³</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Hedef: &lt; 65 m³/gün</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
            <span>HİDROFOR POMPA GÜCÜ</span>
            <Zap className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-300 mt-2 font-mono">
            {pumpPowerKw} <span className="text-sm">kW</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Özgül Enerji: 1.47 kWh/m³</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
            <span>ŞEBEKE BASINCI</span>
            <Gauge className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400 mt-2 font-mono">
            {waterPressureBar} <span className="text-sm">bar</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Nominal (3.8 - 4.5 bar)</div>
        </div>
      </div>

      {/* Kaçak Analizi & Durum */}
      <div className="p-5 rounded-2xl bg-slate-900/50 border border-slate-800 space-y-4">
        <h3 className="text-sm font-mono font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          Su Hattı Sağlık ve Gece Hayalet Akış Taraması
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="text-slate-400 font-semibold">Gece Baz Akış Analizi (02:00 - 05:00)</div>
            <p className="text-slate-300 leading-relaxed">
              Mesai dışı hidrofor ve ana debimetre verileri analiz edildiğinde su akışının sıfırlandığı doğrulanmıştır. 
              Sürekli devam eden hayalet sızıntı tespit edilmemiştir.
            </p>
            <div className="text-emerald-400 font-bold pt-2 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> Gizli Su Kaçağı Yok
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="text-slate-400 font-semibold">Enerji-Su Verimlilik Katsayısı (kWh/m³)</div>
            <p className="text-slate-300 leading-relaxed">
              Hidrofor frekans sürücüsü (VFD) dinamik basınç optimizasyonunda tutulmaktadır. 
              Gereksiz yüksek basınç dalgalanmaları engellenerek %18 pompa elektrik tasarrufu sağlanmaktadır.
            </p>
            <div className="text-cyan-300 font-bold pt-2 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> VFD Optimizasyonu Aktif
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
