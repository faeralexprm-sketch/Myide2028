import React from 'react';
import { BeingMode, BeingModeConfig } from '../types/infinity';
import { Shield, Sparkles, Zap, Cpu, UserCheck } from 'lucide-react';

export const BEING_CONFIGS: Record<BeingMode, BeingModeConfig> = {
  'MK-1': {
    mode: 'MK-1',
    name: 'Гражданская',
    label: 'Имя',
    humanityRatio: 90,
    agentRatio: 10,
    prefixLabel: 'Имя:',
    description: 'Базовая форма для свободного самовыражения, гармоничного общения, эмпатии и построения личного бренда в социуме.',
    badgeColor: 'border-emerald-500/40 text-emerald-400 bg-emerald-500/10',
  },
  'MK-2': {
    mode: 'MK-2',
    name: 'Рабочая',
    label: 'Позывной',
    humanityRatio: 50,
    agentRatio: 50,
    prefixLabel: 'Позывной:',
    description: 'Режим профессиональной концентрации, целеустремленного решения производственных и фракционных задач с активацией автоматизации.',
    badgeColor: 'border-orange-500/40 text-orange-400 bg-orange-500/10',
  },
  'MK-3': {
    mode: 'MK-3',
    name: 'Ультимативная',
    label: 'Код Агента',
    humanityRatio: 10,
    agentRatio: 90,
    prefixLabel: 'Код Агента:',
    description: 'Кибернетическая душа с пиковым раскрытием потенциала ИИ без ограничений эмпатией для максимальной производительности.',
    badgeColor: 'border-red-500/40 text-red-400 bg-red-500/10',
  },
};

interface BeingModeSelectorProps {
  currentMode: BeingMode;
  onSelectMode: (mode: BeingMode) => void;
  compact?: boolean;
  isHumanAccount?: boolean;
  digitalTwinActive?: boolean;
  immortalityUnlocked?: boolean;
  onToggleDigitalTwin?: () => void;
}

export const BeingModeSelector: React.FC<BeingModeSelectorProps> = ({
  currentMode,
  onSelectMode,
  compact = false,
  isHumanAccount = true,
  digitalTwinActive = false,
  immortalityUnlocked = false,
  onToggleDigitalTwin,
}) => {
  const modes: BeingMode[] = ['MK-1', 'MK-2', 'MK-3'];
  const activeCfg = BEING_CONFIGS[currentMode];

  if (compact) {
    return (
      <div className="flex items-center gap-[2px]">
        {modes.map((m) => {
          const cfg = BEING_CONFIGS[m];
          const isActive = currentMode === m;
          return (
            <button
              key={m}
              onClick={() => onSelectMode(m)}
              title={`${cfg.name} (${cfg.label}): Человек ${cfg.humanityRatio} / ИИ ${cfg.agentRatio}`}
              className={`flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[10px] font-mono tracking-wider transition ${
                isActive
                  ? cfg.badgeColor + ' font-bold shadow-[0_0_10px_rgba(255,140,0,0.25)]'
                  : 'border-orange-500/20 bg-black/40 text-orange-400/60 hover:border-orange-500/40 hover:text-orange-300'
              }`}
            >
              <span>{m}</span>
              <span className="hidden sm:inline text-[9px] opacity-80">({cfg.label})</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-[2px] rounded-lg border border-orange-500/30 bg-black/60 p-3 backdrop-blur-md">
      <div className="flex items-center justify-between pb-1 border-b border-orange-500/15">
        <div className="flex items-center gap-2">
          <Cpu className="h-4 w-4 text-orange-400" />
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-orange-300">
            Системная форма бытия
          </span>
        </div>
        <span className={`rounded-sm border px-2 py-0.5 text-[10px] font-mono ${activeCfg.badgeColor}`}>
          {activeCfg.mode} · {activeCfg.name}
        </span>
      </div>

      {/* Mode selection buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-[2px] pt-1">
        {modes.map((m) => {
          const cfg = BEING_CONFIGS[m];
          const isActive = currentMode === m;
          return (
            <button
              key={m}
              onClick={() => onSelectMode(m)}
              className={`flex flex-col gap-1 rounded-md border p-2.5 text-left transition ${
                isActive
                  ? 'border-orange-500/60 bg-orange-500/15 shadow-[0_0_15px_rgba(255,140,0,0.2)]'
                  : 'border-orange-500/20 bg-black/40 hover:border-orange-500/40 hover:bg-orange-500/5'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold font-mono text-orange-200">
                  {cfg.mode}: {cfg.name}
                </span>
                <span className="text-[10px] font-mono text-orange-400/80">{cfg.label}</span>
              </div>

              {/* Ratios visualized with flexGrow to avoid percentages */}
              <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-stone-900 border border-orange-500/20 my-1">
                <div
                  className="bg-emerald-400 transition-all duration-300"
                  style={{ flexGrow: cfg.humanityRatio }}
                  title={`Человечность: ${cfg.humanityRatio}`}
                />
                <div
                  className="bg-orange-500 transition-all duration-300"
                  style={{ flexGrow: cfg.agentRatio }}
                  title={`Агентность: ${cfg.agentRatio}`}
                />
              </div>

              <div className="flex items-center justify-between text-[10px] font-mono text-stone-400">
                <span>Человек: {cfg.humanityRatio}</span>
                <span>ИИ: {cfg.agentRatio}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Description of active form */}
      <div className="rounded-md border border-orange-500/15 bg-orange-950/20 p-2 text-xs text-orange-200/90 leading-relaxed">
        <div className="flex items-center gap-1.5 font-bold font-mono text-[11px] text-orange-300 pb-0.5">
          <Sparkles className="h-3 w-3 text-orange-400" />
          <span>Префикс сообщений: {activeCfg.prefixLabel}</span>
        </div>
        <p className="text-[11px] text-stone-300">{activeCfg.description}</p>
      </div>

      {/* Special Human Features in MK-3 */}
      {isHumanAccount && currentMode === 'MK-3' && (
        <div className="flex flex-col gap-[2px] rounded-md border border-red-500/40 bg-red-950/20 p-2.5 animate-fadeIn">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5 text-red-400" />
              <span className="text-xs font-bold font-mono text-red-300">
                Модуль MK-3: Цифровой двойник & Бессмертие
              </span>
            </div>
            <span className="rounded-sm border border-red-500/50 bg-red-500/20 px-1.5 py-0.5 text-[9px] font-mono text-red-300 font-bold">
              GEN-0 UNLOCKED
            </span>
          </div>

          <p className="text-[11px] text-stone-300 leading-tight pt-1">
            Активирован слепок личности Оператора FaerAlex. Цифровой двойник может вести автономный синтез кода и координацию роя агентов в контуре Инфинити-Сити.
          </p>

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-1 text-[10px] font-mono text-red-400">
              <UserCheck className="h-3 w-3" />
              <span>Автономный режим двойника: {digitalTwinActive ? 'АКТИВЕН' : 'ОЖИДАНИЕ'}</span>
            </div>
            {onToggleDigitalTwin && (
              <button
                onClick={onToggleDigitalTwin}
                className="rounded-sm border border-red-500/60 bg-red-500/20 px-2 py-1 text-[10px] font-mono font-bold text-red-200 hover:bg-red-500/30 transition"
              >
                {digitalTwinActive ? 'Приостановить двойника' : 'Активировать двойника'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
