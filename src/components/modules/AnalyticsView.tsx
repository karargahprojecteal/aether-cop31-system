import React from 'react';
import { useTelemetry } from '../../context/TelemetryContext';
import { 
  BarChart3, 
  TrendingUp, 
  Clock, 
  Leaf, 
  Calendar,
  Sparkles
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts';

export const AnalyticsView: React.FC = () => {
  const { history, metrics } = useTelemetry();

  // 24-Hour hourly breakdown data (synthetic baseline vs actual profile for analytics)
  const hourlyData = [
    { hour: '00:00', actual: 18, baseline: 32, phantom: 14, tariff: 2.1 },
    { hour: '02:00', actual: 16, baseline: 30, phantom: 14, tariff: 1.9 },
    { hour: '04:00', actual: 15, baseline: 28, phantom: 13, tariff: 1.9 },
    { hour: '06:00', actual: 24, baseline: 34, phantom: 10, tariff: 2.4 },
    { hour: '08:00', actual: 52, baseline: 64, phantom: 12, tariff: 3.8 },
    { hour: '10:00', actual: 68, baseline: 78, phantom: 10, tariff: 4.2 },
    { hour: '12:00', actual: 58, baseline: 72, phantom: 14, tariff: 3.5 },
    { hour: '14:00', actual: 74, baseline: 88, phantom: 14, tariff: 4.6 },
    { hour: '16:00', actual: 62, baseline: 76, phantom: 14, tariff: 4.8 },
    { hour: '18:00', actual: 44, baseline: 58, phantom: 14, tariff: 4.1 },
    { hour: '20:00', actual: 26, baseline: 42, phantom: 16, tariff: 3.2 },
    { hour: '22:00', actual: 20, baseline: 36, phantom: 16, tariff: 2.5 },
  ];

  return (
    <div className="space-y-6">
      {/* Başlık */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/70 border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-cyan-400" />
            <h2 className="text-lg font-bold text-white tracking-wide">AETHER Derin Analitik & Eğilimler</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            24 saatlik yük dağılımı, hayalet tüketim saatlik ısı haritası ve tasarruf korelasyonu
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="px-3 py-1 rounded-full bg-slate-950 border border-slate-800 text-slate-300">
            Periyot: Son 24 Saat
          </span>
        </div>
      </div>

      {/* Büyük Grafik: Saatlik Gerçekleşen vs Baz Yük Karşılaştırması */}
      <div className="p-5 rounded-2xl bg-slate-900/50 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-mono font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            Saatlik Güç Profili: AETHER Optimizasyonu vs Ham Baz Tüketim (kW)
          </h3>
          <div className="flex items-center gap-4 text-xs font-mono">
            <span className="flex items-center gap-1.5 text-slate-400">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500/60" /> Baz Yük
            </span>
            <span className="flex items-center gap-1.5 text-cyan-400 font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" /> Optimize Güç
            </span>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={hourlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorBaseline" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.0}/>
                </linearGradient>
                <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4}/>
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.05}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="hour" stroke="#64748b" tick={{ fontSize: 11 }} />
              <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.75rem', fontSize: '12px' }}
                labelStyle={{ color: '#94a3b8', fontFamily: 'monospace' }}
              />
              <Area type="monotone" dataKey="baseline" stroke="#f43f5e" strokeWidth={2} strokeDasharray="4 4" fill="url(#colorBaseline)" name="Baz Tüketim (kW)" />
              <Area type="monotone" dataKey="actual" stroke="#06b6d4" strokeWidth={2.5} fill="url(#colorActual)" name="AETHER Güç (kW)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Alt Grafikler: Saatlik Hayalet Yük & Tarife Dağılımı */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-2xl bg-slate-900/50 border border-slate-800 space-y-4">
          <h3 className="text-sm font-mono font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-400" />
            Saatlik Yakalanan Hayalet Yük (kW)
          </h3>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourlyData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="hour" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.75rem', fontSize: '11px' }}
                />
                <Bar dataKey="phantom" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Hayalet Yük (kW)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900/50 border border-slate-800 space-y-4">
          <h3 className="text-sm font-mono font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
            <Leaf className="w-4 h-4 text-emerald-400" />
            Kümülatif COP31 Karbon & Finansal Tasarruf İndeksi
          </h3>
          <div className="space-y-3 font-mono text-xs">
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center">
              <span className="text-slate-400">Günlük Engellenen CO2e:</span>
              <span className="text-emerald-400 font-bold text-base">{metrics.savedCo2KgToday.toFixed(1)} kg</span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center">
              <span className="text-slate-400">Günlük Finansal Tasarruf:</span>
              <span className="text-cyan-300 font-bold text-base">₺{metrics.savedCostTryToday.toFixed(1)}</span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center">
              <span className="text-slate-400">Verimlilik Skoru:</span>
              <span className="text-white font-bold text-base">{metrics.efficiencyScore} / 100</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
