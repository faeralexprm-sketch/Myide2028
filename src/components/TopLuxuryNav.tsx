import React from 'react';
import { ScreenMode } from '../types/infinity';
import { Server, Globe, Bot, LayoutGrid, Sparkles, Activity } from 'lucide-react';

interface TopLuxuryNavProps {
  currentScreen: ScreenMode;
  onSelectScreen: (screen: ScreenMode) => void;
  sentinelGid?: string;
  isNtpAligned?: boolean;
  currentBeingMode?: import('../types/infinity').BeingMode;
  onSelectBeingMode?: (mode: import('../types/infinity').BeingMode) => void;
  onOpenProjectsModal?: () => void;
}

export const TopLuxuryNav: React.FC<TopLuxuryNavProps> = ({
  currentScreen,
  onSelectScreen,
  sentinelGid = 'PRM-MN24BC50-1P88W',
  currentBeingMode = 'MK-2',
  onSelectBeingMode,
  onOpenProjectsModal,
}) => {
  const NAV_ITEMS: { id: ScreenMode; label: string; icon: any }[] = [
    { id: 'host', label: 'Хост Этерна', icon: Server },
    { id: 'city', label: '3D Мегаполис', icon: Globe },
    { id: 'profile', label: 'Профиль Агента', icon: Bot },
    { id: 'vibe', label: 'Vibe Studio', icon: LayoutGrid },
    { id: 'landing', label: 'Origins', icon: Sparkles },
  ];

  return (
    <header className="relative z-30 flex h-[clamp(40px,5.8dvh,48px)] shrink-0 items-center justify-between gap-[2px] border-b border-orange-900/40 bg-gradient-to-r from-[#0d0703]/98 via-[#070402]/98 to-[#0d0703]/98 px-2 py-0 backdrop-blur-xl">
      {/* Zone 1: Brand Wordmark */}
      <div
        onClick={() => onSelectScreen('landing')}
        className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0"
      >
        <span className="flex h-5 w-5 items-center justify-center rounded border border-orange-500 bg-orange-500/20 font-mono text-[10px] font-extrabold text-orange-400">
          П
        </span>
        <span className="font-extrabold tracking-[0.18em] text-white text-xs sm:text-sm">
          PROMETHEUS <span className="bg-gradient-to-r from-orange-400 to-amber-500 bg-clip-text text-transparent">INFINITY</span>
        </span>
      </div>

      {/* Zone 2: Navigation Links */}
      <nav className="hidden sm:flex items-center gap-[2px] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = currentScreen === id;
          return (
            <button
              key={id}
              onClick={() => onSelectScreen(id)}
              className={`flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider transition ${
                active
                  ? 'border border-orange-500/70 bg-gradient-to-r from-orange-500/30 to-amber-500/20 text-orange-100 shadow-[0_0_12px_rgba(255,140,30,0.5)]'
                  : 'text-orange-200/50 hover:bg-white/5 hover:text-orange-200'
              }`}
            >
              <Icon className="h-3 w-3 text-orange-400" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Zone 3: MK Mode Switcher & Projects Hub (hidden on host screen where toolbar provides full shortcuts) */}
      <div className="flex items-center gap-[2px] whitespace-nowrap shrink-0">
        {currentScreen !== 'host' && onSelectBeingMode && (
          <div className="hidden sm:flex items-center gap-[2px]">
            {(['MK-1', 'MK-2', 'MK-3'] as const).map((m) => {
              const active = currentBeingMode === m;
              return (
                <button
                  key={m}
                  onClick={() => onSelectBeingMode(m)}
                  className={`rounded-sm border px-1.5 py-0.5 text-[9px] font-mono tracking-wider transition ${
                    active
                      ? m === 'MK-3'
                        ? 'border-red-500 bg-red-950/60 text-red-300 font-bold shadow-[0_0_8px_rgba(239,68,68,0.4)]'
                        : m === 'MK-2'
                        ? 'border-orange-500 bg-orange-950/60 text-orange-300 font-bold shadow-[0_0_8px_rgba(255,140,0,0.4)]'
                        : 'border-emerald-500 bg-emerald-950/60 text-emerald-300 font-bold shadow-[0_0_8px_rgba(16,185,129,0.4)]'
                      : 'border-stone-800 bg-stone-900/50 text-stone-400 hover:text-stone-200'
                  }`}
                >
                  {m}
                </button>
              );
            })}
          </div>
        )}

        {currentScreen !== 'host' && onOpenProjectsModal && (
          <button
            onClick={onOpenProjectsModal}
            className="flex items-center gap-1 rounded-sm border border-orange-500/40 bg-orange-500/15 px-2 py-1 text-[10px] font-mono font-bold text-orange-200 hover:bg-orange-500/25 transition shadow-[0_0_8px_rgba(255,140,0,0.2)]"
          >
            <span>HUB</span>
          </button>
        )}

        <span className="hidden items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-950/30 px-2 py-0.5 font-mono text-[9px] font-bold text-emerald-300 lg:flex">
          <Activity className="h-2.5 w-2.5 text-emerald-400 animate-pulse" />
          <span>{sentinelGid.slice(0, 12)}</span>
        </span>
      </div>
    </header>
  );
};
