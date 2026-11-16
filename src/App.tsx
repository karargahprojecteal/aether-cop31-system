import React, { useState, useEffect } from 'react';
import { TelemetryProvider } from './context/TelemetryContext';
import { DecisionProvider } from './context/DecisionContext';
import { Header } from './components/layout/Header';
import { Sidebar, NavTab } from './components/layout/Sidebar';
import { HardwareSourceModal } from './components/layout/HardwareSourceModal';
import { GeminiConfigModal } from './components/ai-engine/GeminiConfigModal';
import { MetricGrid } from './components/dashboard/MetricGrid';
import { PowerFlowChart } from './components/dashboard/PowerFlowChart';
import { NILMBreakdown } from './components/dashboard/NILMBreakdown';
import { LiveTelemetryTicker } from './components/dashboard/LiveTelemetryTicker';
import { DecisionDeck } from './components/ai-engine/DecisionDeck';
import { WhatIfSimulator } from './components/stress-test/WhatIfSimulator';
import { COP31AuditView } from './components/cop31-report/COP31AuditView';

// 10 Core Modules
import { HubView } from './components/modules/HubView';
import { EnergyView } from './components/modules/EnergyView';
import { AquaView } from './components/modules/AquaView';
import { AtmosView } from './components/modules/AtmosView';
import { AnalyticsView } from './components/modules/AnalyticsView';
import { DevicesView } from './components/modules/DevicesView';
import { SettingsView } from './components/modules/SettingsView';

import { 
  LayoutDashboard, 
  Network,
  Zap,
  Droplets,
  CloudSun,
  BrainCircuit, 
  BarChart3,
  Cpu,
  FileCheck2, 
  Settings as SettingsIcon,
  Sliders,
  Menu,
  X,
  Wifi,
  WifiOff
} from 'lucide-react';
import { SyncManager } from './services/engineering/SyncManager';

const MainLayout: React.FC = () => {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [isSourceModalOpen, setIsSourceModalOpen] = useState<boolean>(false);
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState<boolean>(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);

  useEffect(() => {
    SyncManager.init();

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const mobileNavItems: { id: NavTab; label: string; icon: any }[] = [
    { id: 'overview', label: 'Genel', icon: LayoutDashboard },
    { id: 'hub', label: 'Hub', icon: Network },
    { id: 'energy', label: 'Enerji', icon: Zap },
    { id: 'aqua', label: 'Aqua', icon: Droplets },
    { id: 'atmos', label: 'Atmos', icon: CloudSun },
    { id: 'core', label: 'Core AI', icon: BrainCircuit },
    { id: 'analytics', label: 'Analitik', icon: BarChart3 },
    { id: 'devices', label: 'Cihazlar', icon: Cpu },
    { id: 'reports', label: 'Raporlar', icon: FileCheck2 },
    { id: 'settings', label: 'Ayarlar', icon: SettingsIcon },
  ];

  const handleTabSelect = (tab: NavTab) => {
    setActiveTab(tab);
    setIsMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#080c14] text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      
      {/* Üst Komuta Başlığı */}
      <Header
        onOpenSourceModal={() => setIsSourceModalOpen(true)}
        onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
      />

      {/* Mobil Modül Seçici Yatay Kaydırma Bandı */}
      <div className="md:hidden flex items-center justify-between px-3 py-2 bg-slate-900/90 border-b border-slate-800 text-xs font-mono">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 max-w-[calc(100vw-80px)]">
          {mobileNavItems.map(item => {
            const Icon = item.icon;
            const isSelected = activeTab === item.id || 
              (item.id === 'overview' && activeTab === 'dashboard') ||
              (item.id === 'core' && (activeTab === 'ai-engine' || activeTab === 'stress-test')) ||
              (item.id === 'reports' && activeTab === 'cop31-report');

            return (
              <button
                key={item.id}
                onClick={() => handleTabSelect(item.id)}
                className={`shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition cursor-pointer ${
                  isSelected 
                    ? 'bg-cyan-950 text-cyan-300 font-bold border border-cyan-700 shadow-sm' 
                    : 'text-slate-400 hover:text-slate-200 bg-slate-950/60 border border-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Mobil Bağlantı Durumu */}
        <div className="shrink-0 pl-2">
          {isOnline ? (
            <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-bold" title="Çevrimiçi">
              <Wifi className="w-3.5 h-3.5" />
            </span>
          ) : (
            <span className="flex items-center gap-1 text-[10px] text-amber-400 font-bold" title="Çevrimdışı (Local-First)">
              <WifiOff className="w-3.5 h-3.5" />
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        
        {/* Yan Menü (Masaüstü) */}
        <Sidebar activeTab={activeTab} onTabChange={handleTabSelect} />

        {/* Ana İçerik Alanı */}
        <main className="flex-1 overflow-y-auto p-3 sm:p-5 lg:p-7 space-y-6 max-w-7xl mx-auto w-full pb-20 md:pb-8">
          
          {/* 1. OVERVIEW / DASHBOARD */}
          {(activeTab === 'overview' || activeTab === 'dashboard') && (
            <div className="space-y-6">
              <MetricGrid />
              <LiveTelemetryTicker />
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <div className="xl:col-span-2">
                  <PowerFlowChart />
                </div>
                <div className="xl:col-span-1">
                  <NILMBreakdown />
                </div>
              </div>
            </div>
          )}

          {/* 2. HUB */}
          {activeTab === 'hub' && <HubView />}

          {/* 3. ENERGY */}
          {activeTab === 'energy' && <EnergyView />}

          {/* 4. AQUA */}
          {activeTab === 'aqua' && <AquaView />}

          {/* 5. ATMOS */}
          {activeTab === 'atmos' && <AtmosView />}

          {/* 6. CORE / AI-ENGINE / STRESS-TEST */}
          {(activeTab === 'core' || activeTab === 'ai-engine') && (
            <div className="space-y-6">
              <DecisionDeck />
              <WhatIfSimulator />
            </div>
          )}
          {activeTab === 'stress-test' && <WhatIfSimulator />}

          {/* 7. ANALYTICS */}
          {activeTab === 'analytics' && <AnalyticsView />}

          {/* 8. DEVICES */}
          {activeTab === 'devices' && <DevicesView />}

          {/* 9. REPORTS / COP31-REPORT */}
          {(activeTab === 'reports' || activeTab === 'cop31-report') && <COP31AuditView />}

          {/* 10. SETTINGS */}
          {activeTab === 'settings' && <SettingsView />}

        </main>
      </div>

      {/* Donanım Kaynağı Değiştirme Modalı */}
      <HardwareSourceModal
        isOpen={isSourceModalOpen}
        onClose={() => setIsSourceModalOpen(false)}
      />

      {/* Gemini API Konfigürasyon Modalı */}
      <GeminiConfigModal
        isOpen={isApiKeyModalOpen}
        onClose={() => setIsApiKeyModalOpen(false)}
      />

    </div>
  );
};

export const App: React.FC = () => {
  return (
    <TelemetryProvider>
      <DecisionProvider>
        <MainLayout />
      </DecisionProvider>
    </TelemetryProvider>
  );
};

export default App;
