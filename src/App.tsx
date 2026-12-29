import React, { useState, useEffect, useCallback } from 'react';
import { ScreenMode, BeingMode } from './types/infinity';
import { TopLuxuryNav } from './components/TopLuxuryNav';
import { LandingScreen } from './components/LandingScreen';
import { PrometheusLoader } from './components/PrometheusLoader';
import { HostWorkspace } from './components/HostWorkspace';
import { ThreeInfinityCity } from './components/ThreeInfinityCity';
import { AgentProfileScreen } from './components/AgentProfileScreen';
import { VibeArchitectScreen } from './components/VibeArchitectScreen';
import { loadPersistedState, savePersistedState } from './services/apiClient';
import { spacetimeClient, SpacetimeSnapshotState } from './services/spacetimeClient';
import { Server, Globe, Bot, LayoutGrid, Sparkles } from 'lucide-react';

function getInitialScreen(): ScreenMode {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return 'host';
  }
  return 'landing';
}

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<ScreenMode>(getInitialScreen);
  const [beingMode, setBeingMode] = useState<BeingMode>('MK-2');
  const [isHubOpen, setIsHubOpen] = useState(false);
  const [isBooting, setIsBooting] = useState(false);
  const [pendingScreen, setPendingScreen] = useState<ScreenMode>('host');
  const [realtime, setRealtime] = useState<SpacetimeSnapshotState>(() => spacetimeClient.getState());

  useEffect(() => {
    const unsub = spacetimeClient.subscribe((snapshot) => {
      setRealtime(snapshot);
    });
    return () => {
      unsub();
    };
  }, []);

  useEffect(() => {
    loadPersistedState()
      .then((res) => {
        if (res.ok && res.state?.beingMode) {
          setBeingMode(res.state.beingMode);
        }
      })
      .catch(() => {});
  }, []);

  // Broadcast live screen navigation events to SpacetimeDB WebSocket Hub
  useEffect(() => {
    spacetimeClient.sendPresence({
      activeScreen: currentScreen,
      beingMode,
      agentName: 'FaerAlex',
      avatarText: 'FA',
      color: '#10b981',
    });
    spacetimeClient.sendNavigation({
      kind: 'screen',
      target: currentScreen,
      beingMode,
      agentName: 'FaerAlex',
    });
  }, [currentScreen, beingMode]);

  const handleChangeBeingMode = (mode: BeingMode) => {
    setBeingMode(mode);
    savePersistedState({ beingMode: mode }).catch(() => {});
  };

  const handleEnterWithLoader = useCallback((target: ScreenMode) => {
    setPendingScreen(target);
    setIsBooting(true);
  }, []);

  const handleBootComplete = useCallback(() => {
    setIsBooting(false);
    setCurrentScreen(pendingScreen);
  }, [pendingScreen]);

  const handleOpenHub = () => {
    setCurrentScreen('host');
    setIsHubOpen(true);
  };

  return (
    <div className="fixed inset-0 m-0 flex flex-col overflow-hidden bg-[#050403] p-0 font-sans text-white select-none">
      {/* Immersive Boot Transition Overlay */}
      {isBooting && (
        <PrometheusLoader
          label={pendingScreen === 'city' ? 'Вход в 3D Мегаполис' : 'Запуск Инфинити-Сити'}
          durationMs={950}
          onComplete={handleBootComplete}
        />
      )}

      {/* Top Luxury Bar (hidden on full-immersion landing screen) */}
      {currentScreen !== 'landing' && (
        <TopLuxuryNav
          currentScreen={currentScreen}
          onSelectScreen={(screen) => setCurrentScreen(screen)}
          sentinelGid="PRM-MN24BC50-1P88W"
          currentBeingMode={beingMode}
          onSelectBeingMode={handleChangeBeingMode}
          onOpenProjectsModal={handleOpenHub}
        />
      )}

      {/* Screen Viewport with strict 0px edges and 2px element gaps */}
      <main className="relative m-0 flex min-h-0 flex-1 flex-col overflow-hidden p-0">
        {currentScreen === 'landing' && (
          <LandingScreen
            onStart={() => handleEnterWithLoader('host')}
            onExplore3D={() => handleEnterWithLoader('city')}
          />
        )}

        {currentScreen === 'host' && (
          <HostWorkspace
            onOpenProfile={() => setCurrentScreen('profile')}
            onOpen3D={() => setCurrentScreen('city')}
            onOpenVibe={() => setCurrentScreen('vibe')}
            beingMode={beingMode}
            onSelectBeingMode={handleChangeBeingMode}
            isProjectsModalOpenExternal={isHubOpen}
            onOpenProjectsModalExternal={() => setIsHubOpen(true)}
            onCloseProjectsModalExternal={() => setIsHubOpen(false)}
            realtimeState={realtime}
          />
        )}

        {currentScreen === 'city' && (
          <ThreeInfinityCity
            onSelectNode={(node) => {
              if (node.id === 'prm-1' || node.id === 'prm-0') {
                setCurrentScreen('profile');
              } else if (node.id === 'prm-2') {
                setCurrentScreen('host');
              }
            }}
          />
        )}

        {currentScreen === 'profile' && (
          <AgentProfileScreen
            onBack={() => setCurrentScreen('host')}
            agentId="PRM-MN24BC50-1P88W"
            beingMode={beingMode}
            onSelectBeingMode={handleChangeBeingMode}
          />
        )}

        {currentScreen === 'vibe' && (
          <VibeArchitectScreen
            onBack={() => setCurrentScreen('host')}
          />
        )}
      </main>

      {/* Mobile Responsive Bottom Dock (hidden on landing screen for full immersion) */}
      {currentScreen !== 'landing' && (
        <nav className="relative z-30 flex shrink-0 justify-around gap-[2px] border-t border-orange-900/40 bg-gradient-to-t from-[#050403] via-[#090503] to-[#050403]/90 px-0 pb-[calc(2px+env(safe-area-inset-bottom))] pt-[2px] sm:hidden backdrop-blur-xl">
          {[
            { id: 'host' as ScreenMode, label: 'Хост', icon: Server },
            { id: 'city' as ScreenMode, label: '3D Сити', icon: Globe },
            { id: 'profile' as ScreenMode, label: 'Агент', icon: Bot },
            { id: 'vibe' as ScreenMode, label: 'Vibe', icon: LayoutGrid },
            { id: 'landing' as ScreenMode, label: 'Origins', icon: Sparkles },
          ].map(({ id, label, icon: Icon }) => {
            const active = currentScreen === id;
            return (
              <button
                key={id}
                onClick={() => setCurrentScreen(id)}
                className={`relative flex flex-1 flex-col items-center justify-center gap-[2px] py-1 text-[9px] font-bold transition active:brightness-125 ${
                  active ? 'text-orange-400' : 'text-orange-200/40 hover:text-orange-200/80'
                }`}
              >
                {active && (
                  <span className="absolute -top-[2px] h-[2px] w-[20px] rounded bg-orange-500 shadow-[0_0_8px_1px_rgba(255,140,30,0.9)]" />
                )}
                <Icon className="h-4 w-4" />
                <span className="leading-none">{label}</span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}
