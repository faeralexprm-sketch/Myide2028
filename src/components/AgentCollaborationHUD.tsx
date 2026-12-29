import React, { useState } from 'react';
import {
  Activity,
  Compass,
  Edit3,
  Eye,
  Lock,
  Radio,
  Unlock,
  Users,
  X,
  FileCode,
  ArrowUpRight,
} from 'lucide-react';
import {
  AgentSessionPresence,
  FileLockout,
  NavigationEvent,
  ScreenMode,
  SpacetimeConnectionStatus,
} from '../types/infinity';

interface AgentCollaborationHUDProps {
  isOpen: boolean;
  onClose: () => void;
  status: SpacetimeConnectionStatus;
  connectedClients: number;
  sessionId: string | null;
  presences: AgentSessionPresence[];
  lockouts: FileLockout[];
  navigationTrail: NavigationEvent[];
  onJumpToFile: (filePath: string) => void;
  onForceUnlock?: (filePath: string) => void;
}

const SCREEN_LABELS: Record<ScreenMode, string> = {
  landing: 'Origins',
  host: 'Хост Этерна',
  city: '3D Мегаполис',
  profile: 'Профиль',
  vibe: 'Vibe Studio',
  projects: 'Галерея',
};

const NAV_KIND_LABELS: Record<NavigationEvent['kind'], string> = {
  screen: 'экран',
  'file-open': 'открыл',
  'file-edit': 'редактирует',
  'file-save': 'сохранил',
  'lock-acquire': 'блокировка',
  'lock-release': 'снят замок',
  connect: 'вход в hub',
};

export const AgentCollaborationHUD: React.FC<AgentCollaborationHUDProps> = ({
  isOpen,
  onClose,
  status,
  connectedClients,
  sessionId,
  presences,
  lockouts,
  navigationTrail,
  onJumpToFile,
  onForceUnlock,
}) => {
  const [tab, setTab] = useState<'agents' | 'trail'>('agents');

  if (!isOpen) return null;

  const isLive = status === 'ws-hub' || status === 'spacetimedb';
  const badgeText =
    status === 'spacetimedb'
      ? 'SPACETIMEDB LIVE'
      : status === 'ws-hub'
      ? 'WS-HUB LIVE'
      : status === 'connecting'
      ? 'SYNCING…'
      : 'RECONNECTING';

  const statusClasses =
    status === 'spacetimedb'
      ? 'border-emerald-500/50 bg-emerald-950/50 text-emerald-300'
      : status === 'ws-hub'
      ? 'border-orange-500/50 bg-orange-950/50 text-orange-200'
      : status === 'connecting'
      ? 'border-amber-500/40 bg-amber-950/40 text-amber-200'
      : 'border-red-500/40 bg-red-950/40 text-red-300';

  const sortedPresences = [...presences].sort((a, b) => {
    if (a.sessionId === sessionId) return -1;
    if (b.sessionId === sessionId) return 1;
    if (a.mode !== b.mode) return a.mode === 'editing' ? -1 : 1;
    return b.updatedAt - a.updatedAt;
  });

  const formatClock = (ts: number) => {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <section
      data-testid="agent-collab-hud"
      className="fixed bottom-[calc(132px+env(safe-area-inset-bottom))] left-[2px] z-40 flex max-h-[min(360px,56dvh)] w-[min(360px,calc(100vw-4px))] flex-col overflow-hidden rounded-[12px] border border-orange-500/40 bg-[#0c0805]/95 shadow-[0_0_32px_-8px_rgba(255,120,20,0.45)] backdrop-blur-xl sm:bottom-[calc(92px+env(safe-area-inset-bottom))]"
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between gap-[2px] border-b border-orange-900/40 bg-gradient-to-r from-[#1a0d06]/90 to-[#0e0703]/90 px-2.5 py-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <Radio className={`h-3.5 w-3.5 shrink-0 ${isLive ? 'text-emerald-400 animate-pulse' : 'text-amber-400'}`} />
          <span className="truncate text-[11px] font-extrabold uppercase tracking-[0.16em] text-orange-100">
            Collab HUD
          </span>
          <span className={`shrink-0 rounded-full border px-1.5 py-0.5 font-mono text-[8px] font-bold ${statusClasses}`}>
            {badgeText}
          </span>
        </div>
        <button
          onClick={onClose}
          aria-label="Закрыть Collab HUD"
          className="rounded p-1 text-orange-300/70 transition hover:bg-orange-500/15 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Metrics Strip */}
      <div className="grid shrink-0 grid-cols-3 gap-[2px] border-b border-orange-900/30 bg-black/50 p-[2px] font-mono text-[9px]">
        <div className="flex items-center justify-between rounded bg-[#140d09] px-2 py-1">
          <span className="text-orange-200/55">Агенты</span>
          <span className="font-bold text-orange-300">{presences.length}</span>
        </div>
        <div className="flex items-center justify-between rounded bg-[#140d09] px-2 py-1">
          <span className="text-orange-200/55">Сессии</span>
          <span className="font-bold text-emerald-300">{connectedClients}</span>
        </div>
        <div className="flex items-center justify-between rounded bg-[#140d09] px-2 py-1">
          <span className="text-orange-200/55">Замки</span>
          <span className="font-bold text-red-300">{lockouts.length}</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex shrink-0 gap-[2px] border-b border-orange-900/30 bg-black/40 p-[2px]">
        <button
          onClick={() => setTab('agents')}
          className={`flex flex-1 items-center justify-center gap-1 rounded py-1 text-[10px] font-bold uppercase tracking-wider transition ${
            tab === 'agents'
              ? 'bg-gradient-to-r from-orange-500 to-amber-600 text-black'
              : 'text-orange-200/60 hover:bg-white/5 hover:text-orange-200'
          }`}
        >
          <Users className="h-3 w-3" />
          <span>Присутствие</span>
        </button>
        <button
          onClick={() => setTab('trail')}
          className={`flex flex-1 items-center justify-center gap-1 rounded py-1 text-[10px] font-bold uppercase tracking-wider transition ${
            tab === 'trail'
              ? 'bg-gradient-to-r from-orange-500 to-amber-600 text-black'
              : 'text-orange-200/60 hover:bg-white/5 hover:text-orange-200'
          }`}
        >
          <Compass className="h-3 w-3" />
          <span>Навигация ({navigationTrail.length})</span>
        </button>
      </div>

      {/* Content */}
      <div className="flex min-h-0 flex-1 flex-col gap-[2px] overflow-y-auto p-[2px]">
        {tab === 'agents' ? (
          sortedPresences.map((agent) => {
            const isSelf = agent.sessionId === sessionId;
            const fileLock = agent.filePath ? lockouts.find((l) => l.filePath === agent.filePath) : undefined;
            return (
              <div
                key={agent.sessionId}
                className={`flex flex-col gap-1 rounded-lg border p-2 transition ${
                  isSelf
                    ? 'border-emerald-500/40 bg-emerald-950/20'
                    : agent.mode === 'editing'
                    ? 'border-orange-500/35 bg-orange-950/15'
                    : 'border-white/5 bg-[#120c08]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span
                      className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border border-white/15 font-mono text-[8px] font-extrabold text-black"
                      style={{ backgroundColor: agent.color }}
                    >
                      {agent.avatarText}
                    </span>
                    <div className="min-w-0 leading-tight">
                      <span className="flex items-center gap-1 truncate text-[11px] font-bold text-orange-50">
                        <span className="truncate">{agent.agentName}</span>
                        {isSelf && (
                          <span className="shrink-0 rounded bg-emerald-500/20 px-1 font-mono text-[7px] text-emerald-300">
                            ВЫ
                          </span>
                        )}
                      </span>
                      <span className="block font-mono text-[8px] text-orange-300/65">
                        {agent.beingMode} · {SCREEN_LABELS[agent.activeScreen] || agent.activeScreen}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`flex shrink-0 items-center gap-0.5 rounded px-1.5 py-0.5 font-mono text-[8px] font-bold uppercase ${
                      agent.mode === 'editing'
                        ? 'border border-orange-500/40 bg-orange-950/50 text-orange-300'
                        : 'border border-sky-500/40 bg-sky-950/40 text-sky-300'
                    }`}
                  >
                    {agent.mode === 'editing' ? <Edit3 className="h-2.5 w-2.5" /> : <Eye className="h-2.5 w-2.5" />}
                    <span>{agent.mode === 'editing' ? 'edit' : 'view'}</span>
                  </span>
                </div>

                {agent.filePath ? (
                  <div className="flex items-center justify-between gap-[2px] rounded bg-black/50 px-2 py-1 font-mono text-[9px]">
                    <button
                      onClick={() => onJumpToFile(agent.filePath)}
                      className="flex min-w-0 flex-1 items-center gap-1 text-left text-orange-200/90 transition hover:text-orange-400"
                    >
                      <FileCode className="h-3 w-3 shrink-0 text-orange-400" />
                      <span className="truncate">{agent.filePath}</span>
                      <ArrowUpRight className="h-2.5 w-2.5 shrink-0 opacity-70" />
                    </button>
                    {fileLock && onForceUnlock && (
                      <button
                        onClick={() => onForceUnlock(fileLock.filePath)}
                        title="Снять блокировку"
                        className="flex shrink-0 items-center gap-0.5 rounded border border-red-500/40 bg-red-950/50 px-1 py-0.5 text-[8px] text-red-300 hover:bg-red-900/50"
                      >
                        <Lock className="h-2 w-2" />
                        <Unlock className="h-2 w-2" />
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-1 rounded bg-black/35 px-2 py-1 font-mono text-[9px] text-stone-400">
                    <Activity className="h-2.5 w-2.5 text-emerald-400/70" />
                    <span>Активен на экране: {SCREEN_LABELS[agent.activeScreen] || agent.activeScreen}</span>
                  </div>
                )}
              </div>
            );
          })
        ) : navigationTrail.length === 0 ? (
          <div className="flex flex-1 items-center justify-center py-6 font-mono text-[10px] text-orange-200/50">
            Ожидание событий навигации…
          </div>
        ) : (
          navigationTrail.map((ev) => (
            <div
              key={ev.id}
              className="flex items-center gap-2 rounded-lg border border-white/5 bg-[#120c08] px-2 py-1.5 font-mono text-[9px]"
            >
              <span
                className="h-[6px] w-[6px] shrink-0 rounded-full"
                style={{ backgroundColor: ev.color }}
              />
              <div className="min-w-0 flex-1 leading-tight">
                <div className="flex items-center gap-1 truncate">
                  <span className="font-bold text-orange-100">{ev.agentName}</span>
                  <span className="text-orange-400/80">{NAV_KIND_LABELS[ev.kind] || ev.kind}</span>
                </div>
                <span className="block truncate text-orange-200/65">
                  {ev.kind === 'screen' ? SCREEN_LABELS[ev.target as ScreenMode] || ev.target : ev.target}
                </span>
              </div>
              <span className="shrink-0 text-[8px] text-stone-500">{formatClock(ev.timestamp)}</span>
            </div>
          ))
        )}
      </div>
    </section>
  );
};
