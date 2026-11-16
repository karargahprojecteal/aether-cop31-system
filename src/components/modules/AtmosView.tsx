import React from 'react';
import { useTelemetry } from '../../context/TelemetryContext';
import { 
  CloudSun, 
  Thermometer, 
  Droplets, 
  Sun, 
  Wind, 
  Compass,
  TrendingDown,
  Info
} from 'lucide-react';

export const AtmosView: React.FC = () => {
  const { telemetry } = useTelemetry();

  const tempC = telemetry?.outdoorTempC || 21.8;
  const humidity = telemetry?.outdoorHumidityPercent || 52;
  const solarIrradiance = telemetry?.solarIrradianceWm2 || 640;

  // Thermal inertia estimation
  const thermalStorageCapacityKwh = 145.0; // Building mass heat capacity
  const preCoolingWindow = '11:00 - 13:00';
  const peakAvoidanceWindow = '14:00 - 17:00';

  return (
    <div className="space-y-6">
      {/* Başlık */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/70 border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <CloudSun className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-bold text-white tracking-wide">AETHER Atmos (Çevre & Meteorolojik Füzyon)</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Dış hava koşulları, güneşlenme radyasyonu ve binanın termal ataleti ile pik yük kaydırma
          </p>
        </div>

        <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-amber-500/10 text-amber-300 border border-amber-500/40 flex items-center gap-1.5">
          <Sun className="w-3.5 h-3.5" />
          GÜNEŞ IŞINIMI OPTİMAL
        </span>
      </div>

      {/* Metrik Kartları */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
            <span>DIŞ HAVA SICAKLIĞI</span>
            <Thermometer className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-2 font-mono">
            {tempC.toFixed(1)} <span className="text-sm text-rose-400">°C</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Hissedilen: {(tempC + 1.2).toFixed(1)} °C</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
            <span>BAĞIL NEM</span>
            <Droplets className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-cyan-300 mt-2 font-mono">
            %{humidity.toFixed(0)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Konfor Aralığı: %40 - %60</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
            <span>GÜNEŞ IŞINIMI</span>
            <Sun className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-300 mt-2 font-mono">
            {solarIrradiance.toFixed(0)} <span className="text-sm">W/m²</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">GES Üretim Potansiyeli: Yüksek</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
            <span>RÜZGAR & BASINÇ</span>
            <Wind className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-bold text-indigo-300 mt-2 font-mono">
            14.2 <span className="text-sm">km/s</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Güneybatı (Lodos) 1014 hPa</div>
        </div>
      </div>

      {/* Termal Atalet ve Pik Kaydırma Stratejisi */}
      <div className="p-5 rounded-2xl bg-slate-900/50 border border-slate-800 space-y-4">
        <h3 className="text-sm font-mono font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
          <Compass className="w-4 h-4 text-cyan-400" />
          Bina Termal Atalet & Pre-Cooling (Ön Soğutma) Dinamiği
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="text-slate-400 font-semibold">Termal Depolama Kapasitesi</div>
            <div className="text-xl font-bold text-cyan-300">{thermalStorageCapacityKwh} kWh eşdeğer</div>
            <p className="text-slate-400 text-[11px]">
              Binanın betonarme kütlesi, dış hava sıcaklığı pik yapmadan önce enerjiyi soğuk hava olarak depolama yeteneğine sahiptir.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="text-slate-400 font-semibold">Ön Soğutma Penceresi (Pre-Cooling)</div>
            <div className="text-xl font-bold text-amber-300">{preCoolingWindow}</div>
            <p className="text-slate-400 text-[11px]">
              Çatı GES üretiminin en yoğun ve elektrik tarifesinin ucuz olduğu saatlerde soğutma derecesi 0.8°C düşürülür.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="text-slate-400 font-semibold">Pik Şebeke Tıraşlama (Peak Shaving)</div>
            <div className="text-xl font-bold text-emerald-400">{peakAvoidanceWindow}</div>
            <p className="text-slate-400 text-[11px]">
              Şebekenin en pahalı ve yüksek karbonlu olduğu saatte chiller kompresörleri kısılır; bina termal ataletiyle serin kalır.
            </p>
          </div>
        </div>

        <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingDown className="w-4 h-4 text-emerald-400" />
            <span>Pik saat yük kaydırma tasarrufu: <strong>~26 kW ortalama rahatlama</strong></span>
          </div>
          <span className="text-emerald-400 font-bold font-mono">%100 Otonom</span>
        </div>
      </div>
    </div>
  );
};
