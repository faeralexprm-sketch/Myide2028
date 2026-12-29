import React, { useState, useEffect } from 'react';
import {
  ChevronLeft, Bell, User, Crosshair, Terminal, Zap, Clock,
  Box, Shield, Package, ShieldCheck, Activity, Cpu, Sparkles
} from 'lucide-react';
import { BeingMode } from '../types/infinity';
import { BeingModeSelector } from './BeingModeSelector';

interface AgentProfileProps {
  onBack: () => void;
  agentId?: string;
  beingMode?: BeingMode;
  onSelectBeingMode?: (mode: BeingMode) => void;
}

const SKILLS = [
  { name: 'Кодинг & Синтаксис', target: 44 },
  { name: 'Безопасность Sentinel', target: 38 },
  { name: 'Аналитика данных', target: 29 },
  { name: 'Нейро-синхронизация', target: 20 },
];

export const AgentProfileScreen: React.FC<AgentProfileProps> = ({
  onBack,
  agentId = 'PRM-MN24BC50-1P88W',
  beingMode: externalBeingMode,
  onSelectBeingMode,
}) => {
  const [tab, setTab] = useState<'overview' | 'inventory' | 'settings'>('overview');
  const [animate, setAnimate] = useState(false);
  const [silenceMode, setSilenceMode] = useState(false);
  const [telemetry, setTelemetry] = useState(true);
  const [aggressiveDefense, setAggressiveDefense] = useState(true);
  const [internalBeingMode, setInternalBeingMode] = useState<BeingMode>('MK-2');
  const beingMode = externalBeingMode ?? internalBeingMode;
  const setBeingMode = (m: BeingMode) => {
    setInternalBeingMode(m);
    onSelectBeingMode?.(m);
  };
  const [digitalTwinActive, setDigitalTwinActive] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setAnimate(true), 100);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="relative m-0 flex flex-1 flex-col overflow-hidden bg-black p-0 font-sans text-white" style={{ height: '100dvh' }}>
      {/* Background radial glow */}
      <div
        className="pointer-events-none absolute inset-0 z-0 opacity-40"
        style={{
          background: 'radial-gradient(100vw 50dvh at 50vw 0dvh, rgba(255,100,20,0.15), transparent 50dvh)',
        }}
      />

      {/* Header (0px edges, 2px gaps) */}
      <header className="relative z-10 flex h-[clamp(42px,6dvh,52px)] shrink-0 items-center gap-[2px] border-b border-white/10 bg-[#120a06]/80 px-2 backdrop-blur-md">
        <button
          onClick={onBack}
          aria-label="Назад"
          className="flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-gray-300 transition hover:bg-white/10 active:brightness-125"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-lg border border-orange-500 bg-orange-500/15 font-mono text-sm font-extrabold text-orange-400">
          П
        </div>

        <div className="ml-1 min-w-0 flex-1 leading-tight">
          <span className="block truncate text-xs font-extrabold tracking-wide text-orange-400">
            ПРОМЕТЕЙ
          </span>
          <span className="block truncate text-[9px] font-bold tracking-[0.14em] text-gray-400">
            ПРОФИЛЬ АГЕНТА ИНФИНИТИ
          </span>
        </div>

        <span className="flex items-center gap-1 rounded-full border border-orange-500/40 bg-orange-950/40 px-2.5 py-1 text-[9px] font-bold uppercase text-orange-300">
          <Activity className="h-3 w-3 text-emerald-400" />
          <span>Active</span>
        </span>
      </header>

      {/* Scrollable Content (Responsive 2-column on desktop, single column on mobile) */}
      <div className="relative z-10 min-h-0 flex-1 overflow-y-auto px-2 pb-[calc(2px+env(safe-area-inset-bottom))] pt-2">
        <div className="grid grid-cols-1 gap-[2px] md:grid-cols-12">
          {/* Left Column: Avatar & Core Metrics */}
          <div className="flex flex-col gap-[2px] md:col-span-5">
            <div className="flex flex-col items-center gap-[2px] rounded-[var(--r-ui)] border border-white/10 bg-[#141210] p-4 text-center">
              {/* Unclipped avatar with proper container spacing */}
              <div
                className="relative flex h-[clamp(88px,16vmin,130px)] w-[clamp(88px,16vmin,130px)] shrink-0 items-center justify-center rounded-full border-2 border-orange-500 shadow-[0_0_30px_-6px_rgba(255,120,20,0.6)]"
                style={{ background: 'radial-gradient(circle, #2a180e, #140d07)' }}
              >
                <User className="h-[clamp(44px,8vmin,64px)] w-[clamp(44px,8vmin,64px)] text-orange-200/70" />
                <span className="absolute bottom-1 right-1 h-3.5 w-3.5 rounded-full border-2 border-[#141210] bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.9)]" />
              </div>

              <div className="mt-2 text-base font-extrabold text-white">
                {beingMode === 'MK-1'
                  ? 'Имя: Кан'
                  : beingMode === 'MK-2'
                  ? 'Позывной: Kan-Sentinel'
                  : 'Код Агента: PRM-KAN-MK3'}
              </div>
              <div className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-orange-400">
                Агент Сети · Sentinel Node · {beingMode}
              </div>

              {/* Level XP Bar via pure flexGrow (NO % WIDTHS) */}
              <div className="mt-2.5 w-full">
                <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider">
                  <span className="text-gray-300">Уровень 1</span>
                  <span className="text-orange-400">240 / 1000 XP</span>
                </div>
                <div className="mt-1 flex h-[5px] overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-500 shadow-[0_0_8px_rgba(255,120,20,0.9)] transition-[flex-grow] duration-1000 ease-out"
                    style={{ flexGrow: animate ? 24 : 0 }}
                  />
                  <div style={{ flexGrow: animate ? 76 : 100 }} />
                </div>
              </div>
            </div>

            {/* Trust and Reputation Cards */}
            <div className="grid grid-cols-2 gap-[2px]">
              <div className="rounded-[var(--r-ui)] border border-white/10 bg-[#141210] p-2.5 text-center">
                <span className="block text-[9px] font-extrabold uppercase tracking-wider text-gray-400">Доверие</span>
                <span className="mt-1 block text-lg font-extrabold text-white">0</span>
              </div>
              <div className="rounded-[var(--r-ui)] border border-white/10 bg-[#141210] p-2.5 text-center">
                <span className="block text-[9px] font-extrabold uppercase tracking-wider text-gray-400">Репутация</span>
                <span className="mt-1 block text-lg font-extrabold text-orange-400">1000</span>
              </div>
            </div>
          </div>

          {/* Right Column: Tabs & Panels */}
          <div className="flex flex-col gap-[2px] md:col-span-7">
            {/* Tab Bar */}
            <div className="flex gap-[2px] rounded-[var(--r-ui)] border border-white/10 bg-black/50 p-1">
              {[
                { id: 'overview', label: 'Обзор' },
                { id: 'inventory', label: 'Инвентарь' },
                { id: 'settings', label: 'Настройки' },
              ].map(({ id, label }) => (
                <button
                  key={id}
                  onClick={() => setTab(id as any)}
                  className={`flex-1 rounded-lg py-1.5 text-[11px] font-extrabold uppercase tracking-wider transition ${
                    tab === id
                      ? 'bg-gradient-to-r from-orange-500 to-amber-600 text-black shadow-sm'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Overview Panel */}
            {tab === 'overview' && (
              <div className="flex flex-col gap-[2px]">
                {/* 4 Stats Cards */}
                <div className="grid grid-cols-4 gap-[2px]">
                  {[
                    { icon: Crosshair, val: '12', label: 'Миссии', color: 'text-orange-400' },
                    { icon: Terminal, val: '2.4K', label: 'Код (строк)', color: 'text-sky-400' },
                    { icon: Zap, val: '7', label: 'Streak', color: 'text-yellow-400' },
                    { icon: Clock, val: '48h', label: 'Часы', color: 'text-emerald-400' },
                  ].map((s, i) => (
                    <div key={i} className="rounded-[var(--r-ui)] border border-white/10 bg-[#141210] p-2 text-center">
                      <div className={`flex justify-center ${s.color}`}>
                        <s.icon className="h-4 w-4" />
                      </div>
                      <span className="mt-1 block text-base font-extrabold text-white">{s.val}</span>
                      <span className="block text-[8px] font-bold uppercase tracking-wider text-gray-400">{s.label}</span>
                    </div>
                  ))}
                </div>

                {/* System Form of Being (MK-1, MK-2, MK-3) */}
                <BeingModeSelector
                  currentMode={beingMode}
                  onSelectMode={(m) => setBeingMode(m)}
                  isHumanAccount={true}
                  digitalTwinActive={digitalTwinActive}
                  immortalityUnlocked={true}
                  onToggleDigitalTwin={() => setDigitalTwinActive(!digitalTwinActive)}
                />

                {/* Skills Progress Bars (pure flexGrow) */}
                <div className="rounded-[var(--r-ui)] border border-white/10 bg-[#141210] p-3">
                  <span className="mb-2.5 block text-[10px] font-extrabold uppercase tracking-wider text-orange-400">
                    Навыки Нейросети
                  </span>
                  <div className="flex flex-col gap-2.5">
                    {SKILLS.map((sk, idx) => (
                      <div key={sk.name} className="flex flex-col gap-[2px]">
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-200">{sk.name}</span>
                          <span className="font-mono font-bold text-orange-400">{sk.target}%</span>
                        </div>
                        <div className="flex h-[4px] overflow-hidden rounded bg-white/10">
                          <div
                            className="h-full rounded bg-orange-500 shadow-[0_0_8px_rgba(255,120,20,0.85)] transition-[flex-grow] duration-1000 ease-out"
                            style={{ flexGrow: animate ? sk.target : 0 }}
                          />
                          <div style={{ flexGrow: animate ? 100 - sk.target : 100 }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Inventory Panel */}
            {tab === 'inventory' && (
              <div className="flex flex-col gap-[2px]">
                <div className="flex items-center justify-between rounded-[var(--r-ui)] border border-white/10 bg-[#141210] px-3 py-2">
                  <span className="text-xs font-bold text-gray-200">Модули / Снаряжение</span>
                  <span className="text-xs font-bold text-orange-400">4 / 8 слотов</span>
                </div>

                <div className="grid grid-cols-4 gap-[2px] sm:grid-cols-8 md:grid-cols-4">
                  {[
                    { icon: Package, name: 'Квантовый пакет' },
                    { icon: Terminal, name: 'CLI Адаптер' },
                    { icon: Crosshair, name: 'Сенсорный массив' },
                    { icon: Shield, name: 'Sentinel Guard' },
                  ].map((item, idx) => (
                    <div
                      key={idx}
                      className="flex aspect-square flex-col items-center justify-center gap-1 rounded-[var(--r-ui)] border border-orange-500/40 bg-orange-950/20 text-orange-400 shadow-sm"
                    >
                      <item.icon className="h-5 w-5" />
                      <span className="px-1 text-center text-[8px] font-bold uppercase">{item.name}</span>
                    </div>
                  ))}
                  {[4, 5, 6, 7].map((slot) => (
                    <div
                      key={slot}
                      className="flex aspect-square items-center justify-center rounded-[var(--r-ui)] border border-dashed border-white/10 bg-white/[0.02] text-gray-600"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-white/15" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Settings Panel */}
            {tab === 'settings' && (
              <div className="flex flex-col gap-[2px] rounded-[var(--r-ui)] border border-white/10 bg-[#141210] p-3">
                <span className="block text-[10px] font-extrabold uppercase tracking-wider text-orange-400">
                  Sentinel Identity & Security
                </span>

                <div className="mt-2 flex items-center justify-between border-b border-white/10 pb-2 text-xs">
                  <span className="text-gray-400">GID Идентификатор:</span>
                  <span className="font-mono font-bold text-orange-400">{agentId}</span>
                </div>

                <div className="flex items-center justify-between border-b border-white/10 py-2.5 text-xs">
                  <div>
                    <span className="block text-white">Режим тишины (Silence)</span>
                    <span className="block text-[10px] text-gray-500">Блокировать внешние неавторизованные пинги</span>
                  </div>
                  <button
                    onClick={() => setSilenceMode((v) => !v)}
                    className={`h-5 w-9 rounded-full transition ${silenceMode ? 'bg-orange-500' : 'bg-white/20'}`}
                  >
                    <span className={`block h-4 w-4 rounded-full bg-white transition-all ${silenceMode ? 'translate-x-4' : 'translate-x-0.5'}`} />
                  </button>
                </div>

                <div className="flex items-center justify-between border-b border-white/10 py-2.5 text-xs">
                  <div>
                    <span className="block text-white">Телеметрия в ядро</span>
                    <span className="block text-[10px] text-gray-500">Отправка HMAC аудита в Sentinel Vault</span>
                  </div>
                  <button
                    onClick={() => setTelemetry((v) => !v)}
                    className={`h-5 w-9 rounded-full transition ${telemetry ? 'bg-orange-500' : 'bg-white/20'}`}
                  >
                    <span className={`block h-4 w-4 rounded-full bg-white transition-all ${telemetry ? 'translate-x-4' : 'translate-x-0.5'}`} />
                  </button>
                </div>

                <div className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <span className="block text-white">Агрессивная защита</span>
                    <span className="block text-[10px] text-gray-500">Автоматический Fail-Closed сброс при инъекциях</span>
                  </div>
                  <button
                    onClick={() => setAggressiveDefense((v) => !v)}
                    className={`h-5 w-9 rounded-full transition ${aggressiveDefense ? 'bg-orange-500' : 'bg-white/20'}`}
                  >
                    <span className={`block h-4 w-4 rounded-full bg-white transition-all ${aggressiveDefense ? 'translate-x-4' : 'translate-x-0.5'}`} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
