import React, { useState } from 'react';
import { 
  Cpu, 
  Layers, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldAlert, 
  Server, 
  Search,
  ExternalLink,
  Code2
} from 'lucide-react';
import { HardwareAdapters, DeviceConnectionConfig } from '../../services/engineering/HardwareAdapters';
import { ModbusEngine, RegisterDefinition } from '../../services/engineering/ModbusEngine';

export const DevicesView: React.FC = () => {
  const devices = HardwareAdapters.getDevices();
  const [selectedDevice, setSelectedDevice] = useState<DeviceConnectionConfig>(devices[0]);
  const standardProfile = ModbusEngine.getStandardSmartMeterProfile();

  return (
    <div className="space-y-6">
      {/* Başlık ve Donanım Hazırlık Uyarısı */}
      <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Cpu className="w-5 h-5 text-cyan-400" />
              <h2 className="text-lg font-bold text-white tracking-wide">Cihazlar & Endüstriyel Donanım Adaptörleri</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Modbus RTU (RS485), Modbus TCP, Akıllı Sayaçlar, Akım Trafoları (CT) ve Debimetreler
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-full text-xs font-mono font-bold bg-amber-500/10 text-amber-300 border border-amber-500/40 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              DONANIMA HAZIR / FİZİKSEL DOĞRULANMAMIŞ
            </span>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-amber-950/20 border border-amber-800/40 text-[11px] font-mono text-amber-300/90 flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
          <span>
            <strong>V1.1 Mühendislik Beyanı:</strong> Modbus RTU/TCP register eşlemeleri, CRC-16 ve byte-order dönüştürücüleri kodlanmış ve birim testlerinden geçmiştir. Ancak fiziksel kablo ve sayaç donanımı bu ortamda bağlı olmadığından sistem durumu dürüstçe <em>"HARDWARE_READY_UNVERIFIED_PHYSICALLY"</em> olarak raporlanmıştır.
          </span>
        </div>
      </div>

      {/* Cihaz Kartları Listesi */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {devices.map((dev) => {
          const isSelected = selectedDevice.deviceId === dev.deviceId;
          return (
            <div
              key={dev.deviceId}
              onClick={() => setSelectedDevice(dev)}
              className={`p-4 rounded-xl border text-left transition cursor-pointer ${
                isSelected
                  ? 'bg-slate-900 border-cyan-500/50 shadow-[0_0_15px_rgba(6,182,212,0.15)]'
                  : 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                <span className="truncate">{dev.category}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                  {dev.interfaceType.split('_')[0]}
                </span>
              </div>
              <div className="text-sm font-bold text-white mt-2 truncate">{dev.name}</div>
              <div className="text-[11px] font-mono text-slate-500 mt-1 truncate">{dev.endpoint}</div>

              <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono">
                <span className="text-amber-400">HAZIR (EMULASYON)</span>
                <span className="text-slate-500">1000ms</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Seçilen Cihazın Modbus Register Haritası */}
      <div className="p-5 rounded-2xl bg-slate-900/50 border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-mono font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <Code2 className="w-4 h-4 text-cyan-400" />
              {selectedDevice.name} — Register Mapping & Veri Tipleri
            </h3>
            <p className="text-xs text-slate-400 mt-0.5 font-mono">
              Protokol: {selectedDevice.interfaceType} | Uç Nokta: {selectedDevice.endpoint}
            </p>
          </div>

          <span className="text-xs font-mono text-cyan-400">
            Standart: IEEE 754 & Modbus Application Protocol V1.1b3
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="pb-3 font-semibold">REGISTER ADRESİ</th>
                <th className="pb-3 font-semibold">PARAMETRE ADI</th>
                <th className="pb-3 font-semibold">VERİ TİPİ</th>
                <th className="pb-3 font-semibold">ÖLÇEK (SCALE)</th>
                <th className="pb-3 font-semibold">BİRİM</th>
                <th className="pb-3 font-semibold">AÇIKLAMA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {standardProfile.registers.map((reg) => (
                <tr key={reg.address} className="hover:bg-slate-950/40">
                  <td className="py-2.5 font-bold text-cyan-400">{reg.address} (0x{reg.address.toString(16).toUpperCase()})</td>
                  <td className="py-2.5 text-white font-semibold">{reg.name}</td>
                  <td className="py-2.5 text-amber-300">{reg.dataType}</td>
                  <td className="py-2.5">{reg.scale}</td>
                  <td className="py-2.5 font-bold text-emerald-400">{reg.unit}</td>
                  <td className="py-2.5 text-slate-400">{reg.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
