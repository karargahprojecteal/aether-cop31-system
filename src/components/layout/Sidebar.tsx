import React from 'react';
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
  Sliders
} from 'lucide-react';
import { useDecisions } from '../../context/DecisionContext';
import { useTelemetry } from '../../context/TelemetryContext';

export type NavTab = 
  | 'overview' 
  | 'hub' 
  | 'energy' 
  | 'aqua' 
  | 'atmos' 
  | 'core' 
  | 'analytics' 
  | 'devices' 
  | 'reports' 
  | 'settings'
  | 'dashboard' 
  | 'ai-engine' 
  | 'stress-test' 
  | 'cop31-report';

interface SidebarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, onTabChange }) => {
  const { state } = useDecisions();
  const { scenarios, metrics } = useTelemetry();

  const pendingDecisionsCount = state.decisions.filter(d => d.status === 'PENDING_APPROVAL').length;
  const activeScenariosCount = scenarios.filter(s => s.isActive).length;

  const navItems = [
    {
      id: 'overview' as NavTab,
      label: 'Overview',
      description: 'Pano & canlı akış',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      id: 'hub' as NavTab,
      label: 'Hub',
      description: 'Merkezi veri köprüsü',
      icon: Network,
      badge: '1.0 Hz',
      badgeColor: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30',
    },
    {
      id: 'energy' as NavTab,
      label: 'Energy',
      description: '1-Faz & 3-Faz güç analizi',
      icon: Zap,
      badge: `${metrics.currentPowerKw.toFixed(0)} kW`,
      badgeColor: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
    },
    {
      id: 'aqua' as NavTab,
      label: 'Aqua',
      description: 'Su akış & hidrofor',
      icon: Droplets,
      badge: null,
    },
    {
      id: 'atmos' as NavTab,
      label: 'Atmos',
      description: 'Çevre & termal atalet',
      icon: CloudSun,
      badge: null,
    },
    {
      id: 'core' as NavTab,
      label: 'Core',
      description: 'AI & kural motoru',
      icon: BrainCircuit,
      badge: pendingDecisionsCount > 0 ? `${pendingDecisionsCount}` : null,
      badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
    },
    {
      id: 'analytics' as NavTab,
      label: 'Analytics',
      description: 'Yük eğrileri & trendler',
      icon: BarChart3,
      badge: null,
    },
    {
      id: 'devices' as NavTab,
      label: 'Devices',
      description: 'Modbus & adaptörler',
      icon: Cpu,
      badge: '4 Cihaz',
      badgeColor: 'bg-slate-800 text-slate-300 border-slate-700',
    },
    {
      id: 'reports' as NavTab,
      label: 'Reports',
      description: 'COP31 & ISO 50001',
      icon: FileCheck2,
      badge: `${metrics.savedCo2KgToday.toFixed(0)} kg`,
      badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    },
    {
      id: 'settings' as NavTab,
      label: 'Settings',
      description: 'RBAC, eşikler & yedek',
      icon: SettingsIcon,
      badge: null,
    },
  ];

  const isCurrentActive = (id: NavTab) => {
    if (activeTab === id) return true;
    if (id === 'overview' && activeTab === 'dashboard') return true;
    if (id === 'core' && (activeTab === 'ai-engine' || activeTab === 'stress-test')) return true;
    if (id === 'reports' && activeTab === 'cop31-report') return true;
    return false;
  };

  return (
    <aside className="w-64 shrink-0 hidden md:flex flex-col border-r border-slate-800/80 bg-[#0a0f1a]/80 backdrop-blur-xl p-3 justify-between overflow-y-auto">
      
      {/* Menü Öğeleri */}
      <div className="space-y-4">
        <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 px-3">
          AETHER MODÜLLERİ (10 ÇEKİRDEK)
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isCurrentActive(item.id);

            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-cyan-950/60 to-slate-900 border-cyan-500/40 text-white shadow-[0_0_12px_rgba(6,182,212,0.15)]'
                    : 'bg-transparent border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className={`p-1.5 rounded-lg border ${
                    active 
                      ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-400' 
                      : 'bg-slate-800/40 border-slate-700/50 text-slate-400'
                  }`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold">{item.label}</div>
                    <div className="text-[10px] text-slate-500">{item.description}</div>
                  </div>
                </div>

                {item.badge && (
                  <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded-full border ${item.badgeColor || 'bg-slate-800 text-slate-300'}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Alt Bilgi & Tesis Profili Kartı */}
      <div className="p-3 rounded-xl border border-slate-800/90 bg-slate-900/50 mt-4">
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-1.5">
          <span>ETKİM SİSTEM DURUMU</span>
          <span className="flex items-center gap-1 text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
            NOMİNAL
          </span>
        </div>
        <div className="space-y-1 text-[10px] font-mono text-slate-400">
          <div className="flex justify-between">
            <span className="text-slate-500">Alan:</span>
            <span className="text-slate-200">14.500 m² (3 Blok)</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Sözleşme Gücü:</span>
            <span className="text-slate-200">180 kW Peak</span>
          </div>
          <div className="flex justify-between pt-1 border-t border-slate-800">
            <span className="text-slate-500">AETHER Tasarruf:</span>
            <span className="text-emerald-400 font-bold">%{metrics.instantSavingPercent} anlık</span>
          </div>
        </div>
      </div>

    </aside>
  );
};
