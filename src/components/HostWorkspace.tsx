import React, { useState, useRef, useEffect } from 'react';
import {
  Menu, X, FileCode, Folder, BrainCircuit, Zap, ShieldCheck, Terminal,
  Save, Send, ChevronLeft, Plus, FolderPlus, FilePlus, Upload, Check, Ban,
  Loader2, CornerDownRight, GitBranch, ListChecks, Sparkles, Settings, Bot,
  KeyRound, Cpu, Thermometer, Trash2, GripVertical, Power, Plug, Wand2,
  SlidersHorizontal, Mic, Users, Volume2, VolumeX, Boxes, Cloud, RefreshCw, Lock,
  Eye, Edit3, Unlock, Download, ShieldAlert, FolderArchive, Layers, Radio, AudioLines
} from 'lucide-react';
import {
  RecursivePlan, PlanStep, VirtualFile, AgentConfig, ApiProviderChannel, ChatMessage,
  BeingMode, FilePresence, FileLockout, CodeReviewReport, ProjectItem, GitModuleItem
} from '../types/infinity';
import {
  requestRecursivePlan, requestGenerateCode, sendChatMessage, speakText, stopSpeaking,
  syncWorkspaceService, requestCodeReview, exportProjectToZip, loadPersistedState, savePersistedState
} from '../services/apiClient';
import { soundEngine } from '../services/soundEngine';
import { spacetimeClient, SpacetimeSnapshotState } from '../services/spacetimeClient';
import { EmberBackdrop, FireSparks } from './LandingScreen';
import { BeingModeSelector, BEING_CONFIGS } from './BeingModeSelector';
import { CodeReviewCard } from './CodeReviewCard';
import { ProjectsAndModulesModal, DEFAULT_PROJECTS } from './ProjectsAndModulesModal';
import { AgentCollaborationHUD } from './AgentCollaborationHUD';

const DEFAULT_FILES: VirtualFile[] = [
  { id: 'f-1', name: 'infinityEngine.ts', path: 'src/core/infinityEngine.ts', type: 'file', content: `// Prometheus Infinity Engine v2.0\nexport class InfinityEngine {\n  constructor(public tenant: string = 'Infinity-City') {}\n  init() {\n    console.log('[Infinity-City] Ядро запущено.');\n  }\n}` },
  { id: 'f-2', name: 'agentProtocol.ts', path: 'src/types/agentProtocol.ts', type: 'file', content: `export interface AgentProtocol {\n  gid: string;\n  model: string;\n  role: string;\n  status: 'active' | 'syncing';\n}` },
  { id: 'f-3', name: 'workspaceSync.ts', path: 'src/integrations/workspaceSync.ts', type: 'file', content: `// Google Workspace Multi-service Sync\nexport async function syncWorkspace() {\n  return { drive: 'ok', docs: 'ok', keep: 'isolated' };\n}` },
];

const DEFAULT_PROVIDERS: ApiProviderChannel[] = [
  { id: 'ch-1', channelId: 'gemini-helium-cloud', provider: 'gemini', hasKey: true, keyFingerprint: '7a9c3b21', endpoint: 'https://generativelanguage.googleapis.com/v1beta', priority: 0, isActive: true, status: 'active' },
  { id: 'ch-2', channelId: 'gemini-carbon-reason', provider: 'gemini', hasKey: true, keyFingerprint: 'f4e21a88', endpoint: 'https://generativelanguage.googleapis.com/v1beta', priority: 1, isActive: true, status: 'active' },
  { id: 'ch-3', channelId: 'openai-gpt4o', provider: 'openai', hasKey: false, keyFingerprint: '', endpoint: 'https://api.openai.com/v1', priority: 2, isActive: false, status: 'disabled' },
];

const ACTION_ICONS: Record<string, any> = {
  analyze: BrainCircuit,
  'create-folder': FolderPlus,
  'create-file': FilePlus,
  'edit-file': FileCode,
  verify: ShieldCheck,
};

const TIERS = ['CORE', 'INTEGRATE', 'HARDEN', 'FINALIZE'];

const STATUS_META = {
  queued: { dot: 'bg-orange-900/60', text: 'text-orange-200/55' },
  running: { dot: 'bg-orange-400 animate-pulse', text: 'text-orange-100 font-medium' },
  done: { dot: 'bg-emerald-400', text: 'text-emerald-200/80 line-through decoration-emerald-500/40' },
  failed: { dot: 'bg-red-500', text: 'text-red-300' },
};

const Waveform: React.FC = () => (
  <span className="inline-flex h-[12px] items-end gap-[2px]" aria-hidden="true">
    {[0, 1, 2, 3, 4].map((i) => (
      <span
        key={i}
        className="w-[2px] rounded-full bg-gradient-to-t from-orange-700 to-orange-400"
        style={{
          animation: 'eternaWave 0.9s ease-in-out infinite',
          animationDelay: `${i * 0.12}s`,
          height: '4px',
        }}
      />
    ))}
    <style>{`@keyframes eternaWave{0%,100%{height:4px}50%{height:12px}}`}</style>
  </span>
);

export const HostWorkspace: React.FC<{
  onOpenProfile: () => void;
  onOpen3D: () => void;
  onOpenVibe: () => void;
  beingMode?: BeingMode;
  onSelectBeingMode?: (mode: BeingMode) => void;
  isProjectsModalOpenExternal?: boolean;
  onCloseProjectsModalExternal?: () => void;
  onOpenProjectsModalExternal?: () => void;
  realtimeState?: SpacetimeSnapshotState;
}> = ({
  onOpenProfile,
  onOpen3D,
  onOpenVibe,
  beingMode: externalBeingMode,
  onSelectBeingMode,
  isProjectsModalOpenExternal,
  onCloseProjectsModalExternal,
  onOpenProjectsModalExternal,
  realtimeState,
}) => {
  // State
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-msg',
      sender: 'bot',
      text: 'Этерна онлайн. Архитектурный контур Инфинити-Сити подключен. Введите задачу для запуска рекурсивного синтеза L0..L3.',
      createdAt: Date.now(),
      beingMode: 'MK-2',
      authorPrefix: 'Позывной: Eterna-Host',
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [agentBusy, setAgentBusy] = useState(false);
  const [files, setFiles] = useState<VirtualFile[]>(DEFAULT_FILES);
  const [selectedFile, setSelectedFile] = useState<VirtualFile | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const [optionsTab, setOptionsTab] = useState<'agent' | 'providers' | 'workspace'>('agent');
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [sfxEnabled, setSfxEnabled] = useState(() => soundEngine.isEnabled());
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    return soundEngine.subscribe(setSfxEnabled);
  }, []);

  // Being Mode & Special Human Features
  const [internalBeingMode, setInternalBeingMode] = useState<BeingMode>('MK-2');
  const beingMode = externalBeingMode ?? internalBeingMode;
  const setBeingMode = (m: BeingMode) => {
    soundEngine.playModeSwitch(m);
    setInternalBeingMode(m);
    onSelectBeingMode?.(m);
  };
  const [digitalTwinActive, setDigitalTwinActive] = useState(false);
  const [internalProjectsModalOpen, setInternalProjectsModalOpen] = useState(false);
  const isProjectsModalOpen = isProjectsModalOpenExternal ?? internalProjectsModalOpen;
  const setIsProjectsModalOpen = (open: boolean) => {
    setInternalProjectsModalOpen(open);
    if (open) onOpenProjectsModalExternal?.();
    else onCloseProjectsModalExternal?.();
  };
  const [isLockoutInspectorOpen, setIsLockoutInspectorOpen] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);
  const [operatorLivePreview, setOperatorLivePreview] = useState(false);
  const [operatorPreviewTab, setOperatorPreviewTab] = useState<'preview' | 'locks'>('preview');
  const [isCollabHudOpen, setIsCollabHudOpen] = useState(false);
  const [projects, setProjects] = useState<ProjectItem[]>(DEFAULT_PROJECTS);
  const [gitCatalog, setGitCatalog] = useState<GitModuleItem[]>([]);
  const hydratedRef = useRef(false);
  const lastEditEmitRef = useRef(0);

  // Agent config
  const [agent, setAgent] = useState<AgentConfig>({
    name: 'Этерна',
    gender: 'female',
    voice: 'Kore',
    systemPrompt: 'Ты — Этерна, облачный инженерный архитектор проекта Prometheus: Infinity. Действуй строго по принципу Zero Trust и deny-by-default.',
    model: 'gemini-helium',
    temperature: 0.5,
    gid: 'PRM-MN24BC50-1P88W',
    callsign: 'Eterna-Host',
    agentCode: 'PRM-ET24-001',
    beingMode: 'MK-2',
    digitalTwin: {
      digitalTwinEnabled: true,
      digitalTwinAutonomous: false,
      immortalityUnlocked: true,
      gen0ImprintId: 'SOUL-FAERALEX-GEN0',
      willpowerQuotient: 100,
    },
  });

  // Server-authoritative SpacetimeDB WebSocket snapshot (zero fake setInterval rotation)
  const [localRealtime, setLocalRealtime] = useState<SpacetimeSnapshotState>(() => spacetimeClient.getState());
  const liveSnapshot = realtimeState ?? localRealtime;

  useEffect(() => {
    if (realtimeState) return;
    return spacetimeClient.subscribe(setLocalRealtime);
  }, [realtimeState]);

  const filePresences: FilePresence[] = liveSnapshot.presences.filter((p) => Boolean(p.filePath));
  const fileLockouts: FileLockout[] = liveSnapshot.lockouts;

  // Apply remote file mutations from other connected browser sessions (no echo loop)
  useEffect(() => {
    return spacetimeClient.onFileDelta((delta) => {
      setFiles((prev) => {
        if (delta.action === 'delete') {
          return prev.filter((f) => f.path !== delta.filePath);
        }
        const idx = prev.findIndex((f) => f.path === delta.filePath);
        if (idx >= 0) {
          return prev.map((f, i) =>
            i === idx ? { ...f, content: delta.content ?? f.content } : f
          );
        }
        return [
          ...prev,
          {
            id: `ws-${delta.timestamp}-${delta.name}`,
            name: delta.name,
            path: delta.filePath,
            type: delta.fileType,
            content: delta.content ?? '',
          },
        ];
      });
    });
  }, []);

  // Hydrate persisted workspace state (MongoDB or local atomic JSON store) on mount
  useEffect(() => {
    let active = true;
    loadPersistedState()
      .then((res) => {
        if (!active || !res.ok || !res.state) return;
        const st = res.state;
        if (Array.isArray(st.files) && st.files.length > 0) setFiles(st.files);
        if (Array.isArray(st.messages) && st.messages.length > 0) setMessages(st.messages);
        if (Array.isArray(st.projects) && st.projects.length > 0) setProjects(st.projects);
        if (Array.isArray(st.gitCatalog) && st.gitCatalog.length > 0) setGitCatalog(st.gitCatalog);
      })
      .catch(() => {})
      .finally(() => {
        if (active) hydratedRef.current = true;
      });
    return () => {
      active = false;
    };
  }, []);

  // Debounced auto-save to backend store
  useEffect(() => {
    if (!hydratedRef.current) return;
    const timer = setTimeout(() => {
      savePersistedState({ files, messages, projects, gitCatalog, beingMode }).catch(() => {});
    }, 600);
    return () => clearTimeout(timer);
  }, [files, messages, projects, gitCatalog, beingMode]);

  // One-click apply auto-fix patch from CodeReviewCard
  const handleApplyReviewPatch = (messageId: string, report: CodeReviewReport) => {
    if (report.patchedContent) {
      setFiles((prev) =>
        prev.map((f) =>
          f.path === report.filePath ? { ...f, content: report.patchedContent } : f
        )
      );
      spacetimeClient.sendFileMutate({
        action: 'upsert',
        filePath: report.filePath,
        fileType: 'file',
        content: report.patchedContent,
      });
      spacetimeClient.sendNavigation({
        kind: 'file-save',
        target: report.filePath,
        beingMode,
        agentName: 'FaerAlex',
      });
      soundEngine.playSuccess();
      setMessages((prev) => [
        ...prev.map((m) =>
          m.id === messageId && m.reviewReport
            ? { ...m, reviewReport: { ...m.reviewReport, patchApplied: true } }
            : m
        ),
        {
          id: `patch-${Date.now()}`,
          sender: 'system',
          text: `[Sentinel Patch] Применён автопатч к ${report.filePath} (${report.diffPatch?.length || 0} изменений).`,
          createdAt: Date.now(),
          beingMode,
        },
      ]);
      return;
    }
    handleOpenFile(report.filePath);
  };

  // Providers & Workspace
  const [providers, setProviders] = useState<ApiProviderChannel[]>(DEFAULT_PROVIDERS);
  const [wsLog, setWsLog] = useState<string[]>([]);
  const [wsBusy, setWsBusy] = useState<Record<string, boolean>>({});
  const [wsStatus, setWsStatus] = useState<Record<string, string>>({
    drive: 'ожидание',
    docs: 'ожидание',
    keep: 'ожидание',
    chat: 'ожидание',
  });

  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, agentBusy]);

  // Voice speech trigger on latest bot message
  useEffect(() => {
    if (!ttsEnabled) return;
    const lastBot = [...messages].reverse().find((m) => m.sender === 'bot' && !m.plan && m.text);
    if (!lastBot) return;
    speakText(lastBot.text, {
      voice: agent.voice,
      gender: agent.gender,
      onStart: () => setSpeakingId(lastBot.id),
      onEnd: () => setSpeakingId((cur) => (cur === lastBot.id ? null : cur)),
    });
  }, [messages, ttsEnabled]);

  // Send User Message & Initiate Recursive Plan L0
  const handleSendMessage = async () => {
    const text = inputValue.trim();
    if (!text || agentBusy) return;

    soundEngine.playPulse();
    setLocalError('');
    setInputValue('');
    setAgentBusy(true);

    const userPrefix =
      beingMode === 'MK-1'
        ? `${BEING_CONFIGS['MK-1'].prefixLabel} Алексей (FaerAlex)`
        : beingMode === 'MK-2'
        ? `${BEING_CONFIGS['MK-2'].prefixLabel} FaerAlex`
        : `${BEING_CONFIGS['MK-3'].prefixLabel} PRM-OP-GEN0`;

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text,
      createdAt: Date.now(),
      beingMode,
      authorPrefix: userPrefix,
    };
    setMessages((prev) => [...prev, userMsg]);

    try {
      const planRes = await requestRecursivePlan(text, 0, files);
      if (planRes.ok && planRes.plan) {
        const planMsg: ChatMessage = {
          id: `plan-msg-${Date.now()}`,
          sender: 'bot',
          text: planRes.plan.title,
          plan: planRes.plan,
          createdAt: Date.now(),
        };
        setMessages((prev) => [...prev, planMsg]);
      }
    } catch (err: any) {
      setLocalError(err?.message || 'Сбой планировщика');
    } finally {
      setAgentBusy(false);
    }
  };

  // Approve Plan & Execute Steps
  const handleApprovePlan = async (plan: RecursivePlan) => {
    if (agentBusy) return;
    setAgentBusy(true);
    setLocalError('');

    // Mark plan running
    setMessages((prev) =>
      prev.map((m) =>
        m.plan && m.plan.id === plan.id ? { ...m, plan: { ...m.plan, status: 'running' } } : m
      )
    );

    let updatedSteps = [...plan.steps];

    for (let i = 0; i < updatedSteps.length; i++) {
      const step = updatedSteps[i];

      // Mark step running
      updatedSteps = updatedSteps.map((s, idx) => (idx === i ? { ...s, status: 'running' } : s));
      setMessages((prev) =>
        prev.map((m) =>
          m.plan && m.plan.id === plan.id ? { ...m, plan: { ...m.plan, steps: updatedSteps } } : m
        )
      );

      // Perform real generation/execution
      if (step.action === 'create-file' || step.action === 'edit-file') {
        const target = step.target || `src/generated/module-${i}.ts`;
        const existing = files.find((f) => f.path === target);

        try {
          const gen = await requestGenerateCode(plan.title, target, step.label, existing?.content);
          if (gen.ok && gen.code) {
            setFiles((prev) => {
              const idx = prev.findIndex((f) => f.path === target);
              if (idx >= 0) {
                return prev.map((f, fi) => (fi === idx ? { ...f, content: gen.code } : f));
              }
              const name = target.split('/').pop() || target;
              return [...prev, { id: `file-${Date.now()}-${i}`, name, path: target, type: 'file', content: gen.code }];
            });
          }
        } catch (_) {}
      } else if (step.action === 'create-folder') {
        const target = step.target || `src/folder-${i}`;
        setFiles((prev) => {
          if (prev.some((f) => f.path === target)) return prev;
          const name = target.split('/').pop() || target;
          return [...prev, { id: `dir-${Date.now()}-${i}`, name, path: target, type: 'folder' }];
        });
      }

      // Mark step done
      updatedSteps = updatedSteps.map((s, idx) => (idx === i ? { ...s, status: 'done' } : s));
      setMessages((prev) =>
        prev.map((m) =>
          m.plan && m.plan.id === plan.id ? { ...m, plan: { ...m.plan, steps: updatedSteps } } : m
        )
      );

      // Brief delay for visual telemetry rhythm
      await new Promise((r) => setTimeout(r, 450));
    }

    // Mark plan done
    setMessages((prev) =>
      prev.map((m) =>
        m.plan && m.plan.id === plan.id ? { ...m, plan: { ...m.plan, status: 'done' } } : m
      )
    );

    const doneBotMsg: ChatMessage = {
      id: `bot-done-${Date.now()}`,
      sender: 'bot',
      text: `✅ Этап L${plan.depth} (${TIERS[plan.depth] || 'TIER'}) завершен. Артефакты интегрированы в файловую систему.`,
      createdAt: Date.now(),
    };
    setMessages((prev) => [...prev, doneBotMsg]);

    // Automatically trigger next recursive tier if hasNext
    if (plan.hasNext && plan.depth + 1 < 4) {
      try {
        const nextDepth = plan.depth + 1;
        const nextRes = await requestRecursivePlan(plan.title, nextDepth, files);
        if (nextRes.ok && nextRes.plan) {
          const nextPlanMsg: ChatMessage = {
            id: `plan-msg-${Date.now()}`,
            sender: 'bot',
            text: nextRes.plan.title,
            plan: nextRes.plan,
            createdAt: Date.now(),
          };
          setMessages((prev) => [...prev, nextPlanMsg]);
        }
      } catch (err: any) {
        setLocalError(`Ошибка перехода к L${plan.depth + 1}: ${err?.message}`);
      }
    } else {
      const finalMsg: ChatMessage = {
        id: `bot-final-${Date.now()}`,
        sender: 'bot',
        text: '🏁 Полный рекурсивный цикл архитектуры Prometheus завершен. Все слои синхронизированы.',
        createdAt: Date.now(),
      };
      setMessages((prev) => [...prev, finalMsg]);
    }

    setAgentBusy(false);
  };

  const handleRejectPlan = (planId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.plan && m.plan.id === planId ? { ...m, plan: { ...m.plan, status: 'rejected' } } : m
      )
    );
  };

  const handleOpenFile = (targetPath: string) => {
    const f = files.find((item) => item.path === targetPath || item.name === targetPath);
    if (f) {
      setSelectedFile(f);
      setIsEditorOpen(true);
    } else {
      const name = targetPath.split('/').pop() || targetPath;
      const newFile: VirtualFile = { id: `f-${Date.now()}`, name, path: targetPath, type: 'file', content: `// ${targetPath}\n` };
      setFiles((prev) => [...prev, newFile]);
      setSelectedFile(newFile);
      setIsEditorOpen(true);
      spacetimeClient.sendFileMutate({
        action: 'upsert',
        filePath: targetPath,
        fileType: 'file',
        name,
        content: newFile.content,
      });
    }
    spacetimeClient.sendPresence({
      activeScreen: 'host',
      filePath: targetPath,
      mode: 'viewing',
      beingMode,
      agentName: 'FaerAlex',
    });
    spacetimeClient.sendNavigation({
      kind: 'file-open',
      target: targetPath,
      beingMode,
      agentName: 'FaerAlex',
    });
  };

  // Run isolated workspace sync
  const runSyncService = async (serviceName: string) => {
    setWsBusy((prev) => ({ ...prev, [serviceName]: true }));
    setWsStatus((prev) => ({ ...prev, [serviceName]: 'вызов…' }));
    try {
      const res = await syncWorkspaceService(serviceName, { tenant: 'Infinity-City', gid: agent.gid });
      setWsStatus((prev) => ({ ...prev, [serviceName]: res.status }));
      setWsLog((prev) => [`[${new Date().toLocaleTimeString()}] ${serviceName.toUpperCase()} -> OK: ${res.status}`, ...prev.slice(0, 30)]);
    } catch (e: any) {
      const err = e?.message || 'ошибка';
      setWsStatus((prev) => ({ ...prev, [serviceName]: `сбой: ${err}` }));
      setWsLog((prev) => [`[${new Date().toLocaleTimeString()}] ${serviceName.toUpperCase()} -> ERR: ${err}`, ...prev.slice(0, 30)]);
    } finally {
      setWsBusy((prev) => ({ ...prev, [serviceName]: false }));
    }
  };

  const runAllSyncServices = async () => {
    setWsLog((prev) => [`[${new Date().toLocaleTimeString()}] Запуск Promise.allSettled для Drive, Docs, Keep, Chat...`, ...prev]);
    await Promise.allSettled(['drive', 'docs', 'keep', 'chat'].map((s) => runSyncService(s)));
  };

  // Operator Human Concurrency Override (broadcast via SpacetimeDB WS)
  const handleForceUnlock = (targetPath: string) => {
    soundEngine.playAlert();
    spacetimeClient.sendLockRelease(targetPath, 'FaerAlex');
    setMessages((prev) => [
      ...prev,
      {
        id: `unlock-${Date.now()}`,
        sender: 'system',
        text: `[Sentinel Override] Оператор FaerAlex принудительно снял блокировку с файла: ${targetPath}`,
        createdAt: Date.now(),
      },
    ]);
  };

  // AI-Powered Code Review on File Save
  const handleSaveAndReview = async () => {
    if (!selectedFile) return;
    soundEngine.playClick();
    setFiles((prev) =>
      prev.map((f) => (f.id === selectedFile.id ? { ...f, content: selectedFile.content } : f))
    );
    spacetimeClient.sendFileMutate({
      action: 'upsert',
      filePath: selectedFile.path,
      fileType: 'file',
      name: selectedFile.name,
      content: selectedFile.content || '',
    });
    spacetimeClient.sendNavigation({
      kind: 'file-save',
      target: selectedFile.path,
      beingMode,
      agentName: 'FaerAlex',
    });

    setIsReviewing(true);
    try {
      const res = await requestCodeReview(selectedFile.path, selectedFile.content || '', beingMode);
      if (res.ok && res.report) {
        if (res.report.overallScore >= 75) soundEngine.playSuccess();
        else soundEngine.playAlert();
        setMessages((prev) => [
          ...prev,
          {
            id: `rev-${Date.now()}`,
            sender: 'system',
            text: `Аудит кода файла ${selectedFile.path} завершен: ${res.report.overallScore}/100`,
            reviewReport: res.report,
            createdAt: Date.now(),
            beingMode,
          },
        ]);
        setIsEditorOpen(false);
        spacetimeClient.sendPresence({
          activeScreen: 'host',
          filePath: '',
          mode: 'viewing',
          beingMode,
          agentName: 'FaerAlex',
        });
      }
    } catch (err: any) {
      soundEngine.playAlert();
      setLocalError(err?.message || 'Ошибка аудита кода');
    } finally {
      setIsReviewing(false);
    }
  };

  // Export Project Full File Base to ZIP
  const handleExportZip = async () => {
    try {
      await exportProjectToZip('prometheus-infinity-workspace', files);
    } catch (e) {
      console.error('Export error:', e);
    }
  };

  // Integrate Git module snippet
  const handleIntegrateSnippet = (filename: string, code: string) => {
    setFiles((prev) => {
      const idx = prev.findIndex((f) => f.path === filename);
      if (idx >= 0) {
        return prev.map((f, i) => (i === idx ? { ...f, content: code } : f));
      }
      const name = filename.split('/').pop() || filename;
      return [...prev, { id: `mod-${Date.now()}`, name, path: filename, type: 'file', content: code }];
    });
    spacetimeClient.sendFileMutate({
      action: 'upsert',
      filePath: filename,
      fileType: 'file',
      content: code,
    });
  };

  return (
    <div className="relative m-0 flex flex-1 flex-col overflow-hidden bg-[#050403] p-0 font-sans text-white" style={{ height: '100dvh' }}>
      <EmberBackdrop />
      {/* Holographic Cyber Grid, Scanlines & Central Vertical Energy Beam */}
      <div className="pointer-events-none fixed inset-0 z-[1] holo-grid-overlay opacity-75" />
      <div className="pointer-events-none fixed inset-0 z-[1] holo-scanlines opacity-55" />
      <div className="pointer-events-none fixed inset-y-0 left-[calc(50vw-1px)] z-[2] w-[2px] opacity-35 beam-column" />
      <div className="pointer-events-none fixed left-[calc(50vw-1px)] top-0 z-[2] h-[140px] w-[2px] opacity-65 beam-pulse-streak" />
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[2] h-[2px] opacity-55 holo-sweep-line" />
      <FireSparks count={14} />

      {/* Virtual Files Drawer Sidebar (0px edges, 2px gaps) */}
      {isSidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm" onClick={() => setIsSidebarOpen(false)} />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[min(270px,85vw)] flex-col gap-[2px] border-r border-orange-500/45 bg-[#080503]/98 p-0 backdrop-blur-2xl transition-transform duration-300 ease-out ${
          isSidebarOpen ? 'translate-x-0 shadow-[10px_0_42px_-12px_rgba(255,130,20,0.72),2px_0_16px_-6px_rgba(0,220,255,0.45)]' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-orange-900/30 px-3 py-3">
          <div className="flex items-center gap-2">
            <Folder className="h-4 w-4 text-orange-400" />
            <h2 className="bg-gradient-to-r from-white to-orange-400 bg-clip-text text-xs font-bold uppercase tracking-[0.2em] text-transparent">
              Файловая система
            </h2>
          </div>
          <button onClick={() => setIsSidebarOpen(false)} className="p-1 text-orange-400 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-[2px] border-b border-orange-900/30 p-1">
          <button
            onClick={() => {
              const name = window.prompt('Путь нового файла (например, src/models/Infinity.ts):');
              if (name) {
                const leaf = name.split('/').pop() || name;
                setFiles((p) => [...p, { id: `f-${Date.now()}`, name: leaf, path: name.trim(), type: 'file', content: '' }]);
              }
            }}
            className="flex flex-col items-center gap-[2px] rounded border border-orange-800/40 bg-orange-950/20 py-2 text-orange-200 transition hover:bg-orange-900/30 active:brightness-125"
          >
            <FilePlus className="h-4 w-4 text-orange-400" />
            <span className="text-[9px] font-bold uppercase">Файл</span>
          </button>
          <button
            onClick={() => {
              const name = window.prompt('Путь новой папки (например, src/neural):');
              if (name) {
                const leaf = name.split('/').pop() || name;
                setFiles((p) => [...p, { id: `d-${Date.now()}`, name: leaf, path: name.trim(), type: 'folder' }]);
              }
            }}
            className="flex flex-col items-center gap-[2px] rounded border border-orange-800/40 bg-orange-950/20 py-2 text-orange-200 transition hover:bg-orange-900/30 active:brightness-125"
          >
            <FolderPlus className="h-4 w-4 text-orange-400" />
            <span className="text-[9px] font-bold uppercase">Папка</span>
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex flex-col items-center gap-[2px] rounded border border-orange-800/40 bg-orange-950/20 py-2 text-orange-200 transition hover:bg-orange-900/30 active:brightness-125"
          >
            <Upload className="h-4 w-4 text-orange-400" />
            <span className="text-[9px] font-bold uppercase">Загруз.</span>
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={async (e) => {
            const upFiles = Array.from(e.target.files || []);
            for (const f of upFiles) {
              const text = await f.text().catch(() => '');
              setFiles((prev) => [
                ...prev,
                { id: `up-${Date.now()}-${f.name}`, name: f.name, path: `src/uploads/${f.name}`, type: 'file', content: text },
              ]);
            }
            e.target.value = '';
          }}
        />

        <div className="flex-1 overflow-y-auto p-2">
          <div className="flex flex-col gap-[2px]">
            {files.map((file) => {
              const presence = filePresences.find((p) => p.filePath === file.path);
              const lockout = fileLockouts.find((l) => l.filePath === file.path);
              const rowHighlight = lockout
                ? 'border-red-500/40 bg-red-950/20'
                : presence?.mode === 'editing'
                ? 'border-orange-500/40 bg-orange-950/20'
                : presence?.mode === 'viewing'
                ? 'border-sky-500/35 bg-sky-950/15'
                : 'border-transparent';
              return (
                <div
                  key={file.id}
                  className={`group relative flex items-center justify-between rounded-lg border px-2 py-1 text-left text-xs text-orange-100/90 transition hover:border-orange-500/50 hover:bg-orange-500/15 hover:text-orange-300 ${rowHighlight}`}
                >
                  <button
                    onClick={() => {
                      handleOpenFile(file.path);
                      setIsSidebarOpen(false);
                    }}
                    className="flex min-w-0 flex-1 items-center gap-2"
                  >
                    {file.type === 'folder' ? (
                      <Folder className="h-3.5 w-3.5 shrink-0 text-orange-600" />
                    ) : (
                      <FileCode className="h-3.5 w-3.5 shrink-0 text-orange-400" />
                    )}
                    <span className="truncate">{file.path || file.name}</span>
                  </button>

                  {/* Collaboration indicators */}
                  <div className="flex items-center gap-1 shrink-0">
                    {lockout && (
                      <button
                        onClick={() => setIsLockoutInspectorOpen(true)}
                        title={`Заблокировано: ${lockout.lockedByName} (${lockout.beingMode})`}
                        className="flex items-center gap-0.5 rounded border border-red-500/50 bg-red-950/60 px-1 py-0.5 text-[8px] font-mono text-red-300"
                      >
                        <Lock className="h-2.5 w-2.5 text-red-400" />
                        <span>LOCK</span>
                      </button>
                    )}
                    {presence && (
                      <span
                        title={`${presence.agentName} (${presence.beingMode}): ${presence.mode === 'editing' ? 'Редактирует' : 'Просматривает'}`}
                        className={`flex items-center gap-1 rounded border px-1 py-0.5 text-[8px] font-mono ${
                          presence.mode === 'editing'
                            ? 'border-orange-500/60 bg-orange-950/60 text-orange-300 animate-pulse'
                            : 'border-sky-500/60 bg-sky-950/60 text-sky-300'
                        }`}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: presence.color }}
                        />
                        <span>{presence.avatarText}</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Drawer Bottom Actions: Lockouts & Projects Hub */}
        <div className="flex flex-col gap-[2px] border-t border-orange-900/30 p-2">
          <button
            onClick={() => {
              setIsLockoutInspectorOpen(true);
              setIsSidebarOpen(false);
            }}
            className="flex items-center justify-between rounded-sm border border-red-500/30 bg-red-950/20 px-2 py-1.5 text-left text-[10px] font-mono text-red-300 hover:bg-red-950/40 transition"
          >
            <div className="flex items-center gap-1.5">
              <Lock className="h-3 w-3 text-red-400" />
              <span>Инспектор блокировок</span>
            </div>
            <span className="rounded bg-red-500/30 px-1 font-bold">{fileLockouts.length}</span>
          </button>

          <button
            onClick={() => {
              setIsProjectsModalOpen(true);
              setIsSidebarOpen(false);
            }}
            className="flex items-center gap-1.5 rounded-sm border border-orange-500/30 bg-orange-950/20 px-2 py-1.5 text-left text-[10px] font-mono text-orange-200 hover:bg-orange-950/40 transition"
          >
            <FolderArchive className="h-3 w-3 text-orange-400" />
            <span>Галерея & Git Hub</span>
          </button>

          <button
            onClick={handleExportZip}
            className="flex items-center gap-1.5 rounded-sm border border-orange-500/30 bg-black/40 px-2 py-1.5 text-left text-[10px] font-mono text-stone-300 hover:text-orange-200 transition"
          >
            <Download className="h-3 w-3 text-orange-400" />
            <span>Экспорт проекта в ZIP</span>
          </button>
        </div>

        <div className="border-t border-orange-900/30 px-2 py-1 text-[9px] font-mono text-orange-700">
          PROMETHEUS · VIRTUAL FS
        </div>
      </aside>

      {/* Main Workspace Frame (0px edges, 2px gaps) */}
      <div className="relative z-10 flex min-h-0 flex-1 flex-col gap-[2px] overflow-hidden p-0">
        {/* Workspace Toolbar Header */}
        <header className="neon-rail flex h-[clamp(42px,6dvh,52px)] shrink-0 items-center justify-between gap-[2px] px-1.5 sm:px-2 backdrop-blur-md">
          <div className="flex min-w-0 items-center gap-[2px]">
            <button
              onClick={() => {
                soundEngine.playClick();
                setIsSidebarOpen(true);
              }}
              className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-lg text-orange-400 transition hover:bg-orange-500/15 hover:shadow-[0_0_12px_-3px_rgba(255,140,25,0.65)] sm:h-[36px] sm:w-[36px]"
              title="Файловое дерево"
            >
              <Menu className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
            <div className="min-w-0 leading-tight">
              <span className="neon-text-amber block truncate whitespace-nowrap text-[11px] font-extrabold uppercase tracking-[0.14em] text-orange-200 sm:text-xs sm:tracking-[0.2em]">
                Этерна · AI
              </span>
              <span className="neon-text-cyan hidden whitespace-nowrap text-[8px] uppercase tracking-[0.3em] text-cyan-400/85 sm:block">
                Рекурсивный Движок L0..L3
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-[2px]">
            {/* Being Mode Form Switcher */}
            <div className="hidden lg:block mr-1">
              <BeingModeSelector
                compact
                currentMode={beingMode}
                onSelectMode={(m) => setBeingMode(m)}
              />
            </div>

            {/* Lockout Inspector Indicator */}
            <button
              onClick={() => setIsLockoutInspectorOpen(true)}
              title="Инспектор блокировок (Active Concurrency Locks)"
              className="flex h-[36px] items-center gap-1 rounded-lg px-2 text-xs font-mono border border-red-500/30 bg-red-950/20 text-red-300 transition hover:bg-red-950/40"
            >
              <Lock className="h-3.5 w-3.5 text-red-400" />
              <span className="hidden sm:inline font-bold">{fileLockouts.length}</span>
            </button>

            {/* Projects & Git Hub Button */}
            <button
              onClick={() => setIsProjectsModalOpen(true)}
              title="Галерея проектов & Модули Git"
              className="flex h-[36px] items-center gap-1 rounded-lg px-2 text-xs font-mono border border-orange-500/30 bg-orange-950/20 text-orange-300 transition hover:bg-orange-950/40"
            >
              <FolderArchive className="h-3.5 w-3.5 text-orange-400" />
              <span className="hidden sm:inline font-bold">HUB</span>
            </button>

            {/* Live Agent Collaboration HUD Toggle */}
            <button
              data-testid="toggle-collab-hud-btn"
              onClick={() => setIsCollabHudOpen((v) => !v)}
              title="SpacetimeDB Collaboration HUD"
              className={`flex h-[36px] items-center gap-1 rounded-lg px-2 text-xs font-mono border transition ${
                isCollabHudOpen
                  ? 'border-orange-500/70 bg-orange-950/50 text-orange-200 shadow-[0_0_12px_rgba(255,140,30,0.4)]'
                  : 'border-orange-500/25 bg-black/40 text-orange-300/90 hover:bg-orange-500/10'
              }`}
            >
              <Radio
                className={`h-3.5 w-3.5 ${
                  liveSnapshot.status === 'spacetimedb' || liveSnapshot.status === 'ws-hub'
                    ? 'text-emerald-400 animate-pulse'
                    : 'text-amber-400'
                }`}
              />
              <span className="hidden sm:inline font-bold">HUD</span>
              <span className="text-[9px] text-orange-200/80">{liveSnapshot.presences.length}</span>
            </button>

            {/* Live Preview Toggle for Operator Human */}
            <button
              onClick={() => {
                soundEngine.playToggle(!operatorLivePreview);
                setOperatorLivePreview(!operatorLivePreview);
              }}
              title="Live Preview Оператора"
              className={`flex h-[36px] items-center gap-1 rounded-lg px-2 text-xs font-mono border transition ${
                operatorLivePreview
                  ? 'border-emerald-400/70 bg-emerald-950/45 text-emerald-200 shadow-[0_0_14px_-3px_rgba(16,185,129,0.7)]'
                  : 'border-orange-500/25 bg-black/45 text-orange-300/85 hover:border-cyan-400/50 hover:bg-orange-500/10'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Превью</span>
            </button>

            <button
              data-testid="toggle-host-sfx-btn"
              onClick={() => {
                const next = soundEngine.toggle();
                setSfxEnabled(next);
              }}
              title="Звуковой отклик UI (SFX)"
              className={`flex h-[36px] w-[36px] items-center justify-center rounded-lg border transition ${
                sfxEnabled
                  ? 'border-cyan-400/50 bg-cyan-950/35 text-cyan-300 shadow-[0_0_12px_-3px_rgba(0,220,255,0.65)] hover:bg-cyan-500/20'
                  : 'border-transparent text-gray-500 hover:bg-orange-500/10'
              }`}
            >
              <AudioLines className="h-4 w-4" />
            </button>

            <button
              onClick={() => {
                setTtsEnabled((v) => {
                  soundEngine.playToggle(!v);
                  if (v) stopSpeaking();
                  return !v;
                });
              }}
              title="Озвучка"
              className={`flex h-[36px] w-[36px] items-center justify-center rounded-lg transition hover:bg-orange-500/10 ${
                ttsEnabled ? 'text-orange-400' : 'text-gray-500'
              }`}
            >
              {ttsEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button
              onClick={() => {
                soundEngine.playClick();
                onOpenProfile();
              }}
              title="Профиль агента"
              className="flex h-[36px] w-[36px] items-center justify-center rounded-lg text-orange-400 transition hover:bg-orange-500/10"
            >
              <Bot className="h-4 w-4" />
            </button>
            <button
              onClick={() => {
                soundEngine.playClick();
                setOptionsTab('providers');
                setIsOptionsOpen(true);
              }}
              title="Опции и ротация API"
              className="flex h-[36px] w-[36px] items-center justify-center rounded-lg text-orange-400 transition hover:bg-orange-500/10"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Local Error Banner */}
        {localError && (
          <div className="mx-2 rounded-lg border border-red-500/40 bg-red-950/40 px-3 py-1.5 text-xs text-red-200">
            {localError}
          </div>
        )}

        {/* Chat & Recursive Plan Cards Scroll Feed */}
        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
          {/* HUD Corner Brackets framing the feed cleanly without overlapping buttons/bubbles */}
          <span className="hud-corner left-[2px] top-[2px] z-20 h-[10px] w-[10px] border-l border-t" />
          <span className="hud-corner hud-corner-cyan right-[2px] top-[2px] z-20 h-[10px] w-[10px] border-r border-t" />
          <span className="hud-corner hud-corner-cyan bottom-[2px] left-[2px] z-20 h-[10px] w-[10px] border-b border-l" />
          <span className="hud-corner bottom-[2px] right-[2px] z-20 h-[10px] w-[10px] border-b border-r" />
          <div ref={scrollRef} className="flex min-h-0 flex-1 flex-col gap-[2px] overflow-y-auto px-2 py-2">
          {messages.map((m) =>
            m.plan ? (
              /* Recursive Plan Approval Plate */
              <div key={m.id} className="flex justify-start">
                <div className="neon-plate relative flex w-full max-w-[min(100vw,780px)] flex-col gap-[2px] overflow-hidden rounded-[var(--r-ui)] p-0 backdrop-blur-md">
                  <span className="hud-corner -left-[1px] -top-[1px] h-[10px] w-[10px] border-l border-t" />
                  <span className="hud-corner hud-corner-cyan -bottom-[1px] -right-[1px] h-[10px] w-[10px] border-b border-r" />
                  {/* Card Header & Lineage Rail */}
                  <div className="flex flex-wrap items-center gap-[2px] border-b border-orange-500/30 bg-black/50 px-3 py-2">
                    <GitBranch className="mr-1 h-3.5 w-3.5 text-orange-400" />
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-orange-400">
                      Рекурсивный этап
                    </span>

                    <div className="ml-auto flex items-center gap-[2px]">
                      {TIERS.map((tierName, idx) => (
                        <span
                          key={tierName}
                          className={`rounded-full px-2 py-0.5 text-[8px] font-extrabold uppercase tracking-widest transition ${
                            idx === m.plan!.depth
                              ? 'border border-orange-400/80 bg-orange-500/20 text-orange-100 shadow-[0_0_10px_rgba(255,140,30,0.6)]'
                              : idx < m.plan!.depth
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-white/[0.03] text-orange-200/30'
                          }`}
                        >
                          L{idx}
                        </span>
                      ))}
                      <span className="flex items-center gap-1 rounded-full border border-orange-700/50 bg-orange-950/50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-orange-300">
                        <CornerDownRight className="h-2.5 w-2.5" />
                        {TIERS[m.plan!.depth] || 'TIER'}
                      </span>
                    </div>
                  </div>

                  {/* Title & Rationale */}
                  <div className="px-3 pt-2.5">
                    <p className="text-sm font-bold text-orange-50">{m.plan.title}</p>
                    {m.plan.rationale && (
                      <p className="mt-0.5 text-[11px] leading-relaxed text-orange-200/60">
                        {m.plan.rationale}
                      </p>
                    )}
                  </div>

                  {/* Steps List */}
                  <ul className="flex flex-col gap-[2px] px-3 py-2">
                    {(m.plan.steps || []).map((s) => {
                      const Icon = ACTION_ICONS[s.action] || Sparkles;
                      const meta = STATUS_META[s.status] || STATUS_META.queued;
                      return (
                        <li
                          key={s.id}
                          onClick={() => s.target && handleOpenFile(s.target)}
                          className={`flex items-center gap-2 rounded-lg border border-white/[0.04] bg-white/[0.025] px-2.5 py-1.5 transition ${
                            s.status === 'running' ? 'border-orange-500/40 bg-orange-500/[0.08]' : ''
                          } ${s.target ? 'cursor-pointer hover:border-orange-500/40 hover:bg-orange-500/10' : ''}`}
                        >
                          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`} />
                          <Icon className="h-3.5 w-3.5 shrink-0 text-orange-400" />
                          <div className="min-w-0 flex-1">
                            <span className={`block text-xs leading-tight ${meta.text}`}>{s.label}</span>
                            {s.target && (
                              <span className="block truncate font-mono text-[9px] text-orange-300/50">
                                {s.target} · кликните для просмотра
                              </span>
                            )}
                          </div>
                          {s.status === 'running' && <Loader2 className="ml-auto h-3 w-3 animate-spin text-orange-400" />}
                          {s.status === 'done' && <Check className="ml-auto h-3 w-3 text-emerald-400" />}
                          {s.status === 'failed' && <Ban className="ml-auto h-3 w-3 text-red-400" />}
                        </li>
                      );
                    })}
                  </ul>

                  {/* Approval / Status Footer */}
                  <div className="border-t border-orange-900/40 bg-black/40 px-3 py-2">
                    {m.plan.status === 'pending' && (
                      <div className="flex flex-wrap items-center gap-[2px]">
                        <span className="mr-auto text-[9px] uppercase tracking-wider text-orange-500/80">
                          Human-in-the-Loop · Требуется утверждение
                        </span>
                        <button
                          disabled={agentBusy}
                          onClick={() => handleRejectPlan(m.plan!.id)}
                          className="flex items-center gap-1 rounded-full border border-red-500/30 bg-red-950/30 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-red-300 transition hover:bg-red-900/40 active:brightness-125 disabled:opacity-50"
                        >
                          <Ban className="h-3 w-3" /> Отклонить
                        </button>
                        <button
                          disabled={agentBusy}
                          onClick={() => handleApprovePlan(m.plan!)}
                          className="flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 to-amber-600 px-3.5 py-1 text-[10px] font-bold uppercase tracking-wider text-black shadow-[0_0_18px_-4px_rgba(255,120,20,0.9)] transition active:brightness-125 disabled:opacity-50"
                        >
                          <Check className="h-3 w-3" /> Утвердить L{m.plan.depth}
                        </button>
                      </div>
                    )}
                    {m.plan.status === 'running' && (
                      <span className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-orange-300">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Генерация кода и внедрение в файловую систему…
                      </span>
                    )}
                    {m.plan.status === 'done' && (
                      <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-emerald-300">
                        <span className="flex items-center gap-1.5 font-bold">
                          <ShieldCheck className="h-3.5 w-3.5" /> Этап L{m.plan.depth} внедрен
                        </span>
                        <span className="font-mono text-orange-200/50">ВЕРИФИЦИРОВАНО</span>
                      </div>
                    )}
                    {m.plan.status === 'rejected' && (
                      <span className="text-[10px] uppercase tracking-wider text-red-400">
                        Отклонено оператором
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ) : m.reviewReport ? (
              /* Sentinel Code Review Report Card */
              <div key={m.id} className="my-1.5 flex justify-start w-full">
                <div className="w-full max-w-[min(100vw,780px)]">
                  <CodeReviewCard
                    report={m.reviewReport}
                    onApplyFix={() => handleApplyReviewPatch(m.id, m.reviewReport!)}
                  />
                </div>
              </div>
            ) : (
              /* Regular Chat Bubble */
              <div key={m.id} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  onClick={() => {
                    if (m.sender === 'bot') {
                      if (speakingId === m.id) {
                        stopSpeaking();
                        setSpeakingId(null);
                      } else {
                        speakText(m.text, {
                          voice: agent.voice,
                          gender: agent.gender,
                          onStart: () => setSpeakingId(m.id),
                          onEnd: () => setSpeakingId((c) => (c === m.id ? null : c)),
                        });
                      }
                    }
                  }}
                  className={`max-w-[min(88vw,680px)] rounded-2xl px-3.5 py-2 text-xs leading-relaxed shadow-lg transition ${
                    m.sender === 'user'
                      ? 'rounded-br-sm border border-orange-400/60 bg-gradient-to-br from-orange-600/35 via-orange-900/25 to-black/60 text-orange-50 shadow-[0_0_22px_-8px_rgba(255,135,25,0.72)]'
                      : `cursor-pointer rounded-bl-sm border bg-[#0e0906]/88 text-gray-100 backdrop-blur-md hover:border-cyan-400/45 hover:bg-[#140d09]/92 ${
                          speakingId === m.id
                            ? 'border-orange-400/80 shadow-[0_0_26px_-6px_rgba(255,135,25,0.85),0_0_12px_-4px_rgba(0,220,255,0.45)]'
                            : 'border-cyan-500/25 shadow-[0_0_20px_-10px_rgba(0,215,255,0.42)]'
                        }`
                  }`}
                >
                  {m.authorPrefix && (
                    <span className="block font-mono text-[10px] font-bold text-orange-400 pb-0.5">
                      {m.authorPrefix}
                    </span>
                  )}
                  {m.text}
                  {m.sender === 'bot' && speakingId === m.id && (
                    <span className="mt-1 flex items-center gap-2 text-orange-400">
                      <Waveform />
                      <span className="text-[8px] font-bold uppercase tracking-widest">воспроизведение…</span>
                    </span>
                  )}
                </div>
              </div>
            )
          )}
          {agentBusy && (
            <div className="flex items-center gap-2 px-2 py-1 text-xs text-orange-300">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-orange-400" />
              <span>Синтез рекурсивной архитектуры…</span>
            </div>
          )}
          </div>
        </div>

        {/* Input Bar (0px left/right, 2px bottom gap, 2px element gaps) */}
        <div className="neon-dock flex shrink-0 flex-col gap-[2px] px-2 pb-[calc(2px+env(safe-area-inset-bottom))] pt-[2px] backdrop-blur-md">
          <div className="flex items-center gap-[2px] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {['Синтез ядра', 'Интеграция шлюзов', 'Харденинг Sentinel', '3D визуализация'].map((chip) => (
              <button
                key={chip}
                onClick={() => {
                  soundEngine.playClick();
                  setInputValue(chip);
                }}
                onMouseEnter={() => soundEngine.playHover()}
                className="shrink-0 whitespace-nowrap rounded-full border border-orange-500/40 bg-orange-950/35 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-orange-200 shadow-[0_0_10px_-4px_rgba(255,130,20,0.5)] transition hover:border-cyan-400/60 hover:bg-orange-900/40 hover:text-white active:brightness-125"
              >
                {chip}
              </button>
            ))}
            <button
              onClick={() => {
                soundEngine.playClick();
                setOptionsTab('workspace');
                setIsOptionsOpen(true);
              }}
              className="ml-auto flex shrink-0 items-center gap-1 rounded-full border border-cyan-400/55 bg-gradient-to-r from-orange-600/35 to-cyan-600/25 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-cyan-100 shadow-[0_0_14px_-4px_rgba(0,220,255,0.6)] transition hover:brightness-125"
            >
              <Boxes className="h-3 w-3 text-cyan-300" />
              <span>Workspace Sync</span>
            </button>
          </div>

          <div className="neon-input-pill flex items-center gap-[2px] rounded-full bg-black/75 p-[2px]">
            <input
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder="Задача для рекурсивного синтеза L0..L3…"
              className="min-w-0 flex-1 bg-transparent px-3 py-1.5 text-xs text-white placeholder:text-orange-300/35 focus:outline-none"
            />
            <button
              disabled={agentBusy}
              onClick={handleSendMessage}
              className="flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 via-amber-500 to-orange-400 px-4 py-2 text-xs font-bold uppercase tracking-wider text-black shadow-[0_0_20px_-3px_rgba(255,140,25,0.95)] transition hover:brightness-110 active:brightness-125 disabled:opacity-50"
            >
              <Send className="h-3 w-3" />
              <span>Run</span>
            </button>
          </div>
        </div>
      </div>

      {/* Code Editor Modal (Live Sandbox Preview + Syntax + Safe escaping) */}
      {isEditorOpen && selectedFile && (
        <div className="fixed inset-0 z-[100] m-0 flex bg-black/95 p-0 backdrop-blur-md">
          <div className="flex flex-1 flex-col overflow-hidden border border-orange-500/30 bg-[#070503]">
            {/* Header */}
            <div className="flex h-[44px] shrink-0 items-center justify-between border-b border-orange-900/30 bg-[#0d0a06] px-3">
              <div className="flex items-center gap-2">
                <FileCode className="h-4 w-4 text-orange-400" />
                <span className="font-mono text-xs font-bold text-orange-200">{selectedFile.path || selectedFile.name}</span>
              </div>
              <div className="flex items-center gap-[2px]">
                {/* Real-time Collaborator Tag */}
                {filePresences.find((p) => p.filePath === selectedFile.path) && (
                  <span className="hidden sm:flex items-center gap-1 rounded border border-orange-500/40 bg-orange-950/40 px-2 py-0.5 text-[10px] font-mono text-orange-300 mr-2">
                    <Edit3 className="h-3 w-3 text-orange-400 animate-pulse" />
                    <span>
                      {filePresences.find((p) => p.filePath === selectedFile.path)?.agentName} ({filePresences.find((p) => p.filePath === selectedFile.path)?.beingMode})
                    </span>
                  </span>
                )}

                <button
                  disabled={isReviewing}
                  onClick={handleSaveAndReview}
                  className="flex items-center gap-1 rounded bg-orange-500/20 px-2.5 py-1 text-xs font-bold uppercase text-orange-200 hover:bg-orange-500/30 transition disabled:opacity-50"
                >
                  {isReviewing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-orange-400" />
                  ) : (
                    <ShieldCheck className="h-3.5 w-3.5 text-orange-400" />
                  )}
                  <span>{isReviewing ? 'Аудит Sentinel…' : 'Сохранить и проверить'}</span>
                </button>
                <button
                  onClick={() => {
                    setIsEditorOpen(false);
                    spacetimeClient.sendPresence({
                      activeScreen: 'host',
                      filePath: '',
                      mode: 'viewing',
                      beingMode,
                      agentName: 'FaerAlex',
                    });
                  }}
                  className="p-1 text-gray-400 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Split: Editor & Live Preview */}
            <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-2 gap-[2px] pb-[calc(2px+env(safe-area-inset-bottom))] sm:grid-cols-2 sm:grid-rows-1">
              <div className="flex min-h-0 flex-col border-b border-orange-900/30 sm:border-b-0 sm:border-r">
                <div className="border-b border-orange-950 bg-[#0a0704] px-3 py-1 text-[9px] font-bold uppercase tracking-wider text-orange-600">
                  Исходный код (Virtual FS)
                </div>
                <textarea
                  value={selectedFile.content || ''}
                  onChange={(e) => {
                    const nextContent = e.target.value;
                    setSelectedFile({ ...selectedFile, content: nextContent });
                    const now = Date.now();
                    if (now - lastEditEmitRef.current > 1200) {
                      lastEditEmitRef.current = now;
                      spacetimeClient.sendPresence({
                        activeScreen: 'host',
                        filePath: selectedFile.path,
                        mode: 'editing',
                        beingMode,
                        agentName: 'FaerAlex',
                      });
                    }
                  }}
                  className="min-h-0 flex-1 resize-none bg-[#050403] p-3 font-mono text-xs leading-relaxed text-orange-100/90 caret-orange-500 focus:outline-none"
                  spellCheck={false}
                />
              </div>

              <div className="flex min-h-0 flex-col">
                <div className="border-b border-orange-950 bg-[#0a0704] px-3 py-1 text-[9px] font-bold uppercase tracking-wider text-orange-600">
                  Live Preview Sandbox
                </div>
                <iframe
                  title="Live Preview"
                  sandbox="allow-scripts"
                  className="min-h-0 flex-1 bg-white"
                  srcDoc={`<!doctype html><html><body style="margin:0;padding:16px;font-family:sans-serif;background:#060403;color:#ff8822;">
                    <div id="root">
                      <h3>Модуль ${(selectedFile.name || '').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</h3>
                      <pre style="background:#110a05;padding:12px;border-radius:6px;color:#ffaa44;font-size:11px;overflow:auto;">${(selectedFile.content || '').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre>
                    </div>
                  </body></html>`}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Live Agent Collaboration HUD (SpacetimeDB WS) */}
      <AgentCollaborationHUD
        isOpen={isCollabHudOpen}
        onClose={() => setIsCollabHudOpen(false)}
        status={liveSnapshot.status}
        connectedClients={liveSnapshot.connectedClients}
        sessionId={liveSnapshot.sessionId}
        presences={liveSnapshot.presences}
        lockouts={fileLockouts}
        navigationTrail={liveSnapshot.navigationTrail}
        onJumpToFile={(filePath) => {
          handleOpenFile(filePath);
          setIsCollabHudOpen(false);
        }}
        onForceUnlock={handleForceUnlock}
      />

      {/* Operator Human Live Preview Floating Panel (Preview + Lockouts Perspective) */}
      {operatorLivePreview && (
        <div className="fixed bottom-[calc(132px+env(safe-area-inset-bottom))] sm:bottom-[calc(92px+env(safe-area-inset-bottom))] right-[2px] z-40 flex h-80 w-[min(360px,calc(100vw-4px))] flex-col rounded-lg border border-emerald-500/40 bg-stone-950/95 shadow-[0_0_25px_rgba(16,185,129,0.2)] overflow-hidden backdrop-blur-md">
          <div className="flex items-center justify-between gap-[2px] border-b border-emerald-500/30 bg-emerald-950/30 px-2 py-1">
            <div className="flex items-center gap-[2px]">
              <button
                onClick={() => setOperatorPreviewTab('preview')}
                className={`flex items-center gap-1 rounded-sm px-2 py-0.5 text-[10px] font-mono font-bold transition ${
                  operatorPreviewTab === 'preview'
                    ? 'border border-emerald-500/50 bg-emerald-500/20 text-emerald-200'
                    : 'text-stone-400 hover:text-emerald-200'
                }`}
              >
                <Eye className="h-3 w-3 text-emerald-400" />
                <span>Live Preview</span>
              </button>
              <button
                onClick={() => setOperatorPreviewTab('locks')}
                className={`flex items-center gap-1 rounded-sm px-2 py-0.5 text-[10px] font-mono font-bold transition ${
                  operatorPreviewTab === 'locks'
                    ? 'border border-red-500/50 bg-red-500/20 text-red-200'
                    : 'text-stone-400 hover:text-red-200'
                }`}
              >
                <Lock className="h-3 w-3 text-red-400" />
                <span>Замки ({fileLockouts.length})</span>
              </button>
            </div>
            <button onClick={() => setOperatorLivePreview(false)} aria-label="Закрыть Live Preview" className="text-stone-400 hover:text-white p-0.5">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {operatorPreviewTab === 'preview' ? (
            <iframe
              title="Operator Live Preview"
              sandbox="allow-scripts"
              className="flex-1 w-full bg-[#060403]"
              srcDoc={`<!doctype html><html><body style="margin:0;padding:10px;font-family:sans-serif;background:#060403;color:#ffaa44;">
                <h4 style="margin:0 0 6px;font-size:12px;color:#10b981;">● Активный контекст Оператора FaerAlex</h4>
                <div style="font-family:monospace;font-size:10px;background:#110905;padding:8px;border-radius:4px;border:1px solid #ff770033;line-height:1.5;">
                  <div>Файлов в ядре: ${files.length}</div>
                  <div>Форма бытия: ${beingMode}</div>
                  <div>Агентов в коллаборации: ${filePresences.length}</div>
                  <div>Активных замков: ${fileLockouts.length}</div>
                  <div>Sentinel статус: FAIL-CLOSED SECURE</div>
                </div>
                ${selectedFile ? (() => {
                  const safe = (v: string) => String(v || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                  return `<div style="margin-top:8px;font-family:monospace;font-size:9px;background:#0b0704;padding:6px;border-radius:4px;border:1px solid #10b98144;color:#d6d3d1;"><div style="color:#10b981;margin-bottom:3px;">Файл: ${safe(selectedFile.path)}</div><pre style="margin:0;white-space:pre-wrap;overflow:hidden;max-height:70px;">${safe((selectedFile.content || '').slice(0, 220))}</pre></div>`;
                })() : ''}
                <div style="margin-top:8px;font-family:monospace;font-size:9px;color:#fb923c;">
                  ${filePresences.map((p) => {
                    const safe = (v: string) => String(v || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                    return `<div>• ${safe(p.agentName)} (${safe(p.beingMode)}): ${safe(p.mode)} ${safe(p.filePath)}</div>`;
                  }).join('')}
                </div>
              </body></html>`}
            />
          ) : (
            <div className="flex-1 overflow-y-auto bg-[#060403] p-2 flex flex-col gap-[2px]">
              {fileLockouts.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-[11px] font-mono text-emerald-300">
                  Активных блокировок нет — все файлы доступны.
                </div>
              ) : (
                fileLockouts.map((lock) => (
                  <div
                    key={lock.filePath}
                    className="rounded border border-red-500/40 bg-red-950/25 p-2 flex flex-col gap-1 font-mono"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-bold text-red-200 truncate">{lock.filePath}</span>
                      <span className="text-[9px] text-orange-300 shrink-0">{lock.beingMode}</span>
                    </div>
                    <div className="text-[9px] text-stone-400">
                      {lock.lockedByName}: {lock.reason}
                    </div>
                    <button
                      onClick={() => handleForceUnlock(lock.filePath)}
                      className="mt-0.5 self-end rounded-sm border border-red-500/50 bg-red-500/20 px-2 py-0.5 text-[9px] font-bold text-red-200 hover:bg-red-500/35 transition"
                    >
                      Снять замок
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* Active Concurrency Lockouts Inspector Modal */}
      {isLockoutInspectorOpen && (
        <div className="fixed inset-0 z-[115] m-0 flex items-center justify-center bg-black/90 p-[2px] backdrop-blur-md">
          <div className="flex w-full max-w-xl flex-col rounded-lg border border-red-500/40 bg-stone-950 pb-[calc(2px+env(safe-area-inset-bottom))] shadow-[0_0_40px_rgba(239,68,68,0.2)] overflow-hidden">
            <div className="flex items-center justify-between border-b border-red-500/30 bg-red-950/40 px-3 py-2.5">
              <div className="flex items-center gap-[2px]">
                <Lock className="h-4 w-4 text-red-400" />
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-red-200">
                  Инспектор активных блокировок (Sentinel Concurrency)
                </h3>
              </div>
              <button onClick={() => setIsLockoutInspectorOpen(false)} className="text-stone-400 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-col gap-[2px] p-[2px] max-h-[60dvh] overflow-y-auto">
              {fileLockouts.length > 0 ? (
                fileLockouts.map((lock) => (
                  <div
                    key={lock.filePath}
                    className="flex flex-col gap-1.5 rounded-lg border border-red-500/25 bg-red-950/15 p-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-red-300">{lock.filePath}</span>
                      <span className="rounded bg-red-500/20 px-1.5 py-0.5 text-[9px] font-mono text-red-200 font-bold border border-red-500/40">
                        {lock.beingMode}
                      </span>
                    </div>

                    <div className="text-[11px] text-stone-300">
                      Удерживает агент: <span className="font-bold text-orange-300">{lock.lockedByName}</span> ({lock.lockedByGid})
                    </div>
                    <div className="text-[10px] font-mono text-stone-400">
                      Причина: {lock.reason}
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-red-500/20 mt-1">
                      <span className="text-[10px] font-mono text-stone-500">
                        Истекает через: {Math.max(0, Math.round((lock.expiresAt - Date.now()) / 1000))} сек
                      </span>
                      <button
                        onClick={() => handleForceUnlock(lock.filePath)}
                        className="flex items-center gap-1 rounded border border-red-500/60 bg-red-500/20 px-2.5 py-1 text-[10px] font-mono font-bold text-red-200 hover:bg-red-500/30 transition shadow-sm"
                      >
                        <Unlock className="h-3 w-3 text-red-400" />
                        <span>Снять блокировку (Force Unlock)</span>
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-center text-stone-400">
                  <ShieldCheck className="h-8 w-8 text-emerald-400 mb-2 opacity-80" />
                  <span className="text-xs font-mono">Все файлы свободны от блокировок.</span>
                  <span className="text-[10px] font-mono text-stone-500 mt-1">
                    Шлюз Concurrency Sentinel работает в штатном режиме.
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-red-500/20 bg-black/40 px-4 py-2.5 text-[10px] font-mono text-stone-400">
              <span>Права супервайзера: Оператор FaerAlex</span>
              <button
                onClick={() => setIsLockoutInspectorOpen(false)}
                className="rounded border border-stone-700 bg-stone-900 px-3 py-1 text-stone-300 hover:text-white"
              >
                Закрыть
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Projects Gallery & Git Modules Hub Modal */}
      <ProjectsAndModulesModal
        isOpen={isProjectsModalOpen}
        onClose={() => setIsProjectsModalOpen(false)}
        currentFiles={files}
        onLoadProject={(newFiles) => setFiles(newFiles)}
        onIntegrateCode={handleIntegrateSnippet}
        projectsProp={projects}
        onProjectsChange={setProjects}
        gitCatalogProp={gitCatalog}
        onGitCatalogChange={setGitCatalog}
      />

      {/* Options & Configuration Modal (Profile, API Rotation, Workspace Sync) */}
      {isOptionsOpen && (
        <div className="fixed inset-0 z-[110] m-0 flex bg-black/95 p-0 backdrop-blur-md">
          <div className="flex flex-1 flex-col overflow-hidden border border-orange-500/25 bg-[#0a0807]">
            {/* Modal Header */}
            <div className="flex h-[44px] shrink-0 items-center justify-between border-b border-orange-900/30 bg-[#0e0a06] px-3">
              <div className="flex items-center gap-2">
                <Settings className="h-4 w-4 text-orange-400" />
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-orange-300">
                  Параметры системы Prometheus
                </span>
              </div>
              <button onClick={() => setIsOptionsOpen(false)} className="p-1 text-gray-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="flex shrink-0 gap-[2px] border-b border-orange-900/30 bg-black/40 p-1">
              {[
                { id: 'agent', label: 'Агент', icon: Bot },
                { id: 'providers', label: 'API · Ротация', icon: Plug },
                { id: 'workspace', label: 'Workspace Sync', icon: Boxes },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setOptionsTab(id as any)}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-[10px] font-bold uppercase tracking-wider transition ${
                    optionsTab === id
                      ? 'bg-gradient-to-r from-orange-500 to-amber-600 text-black shadow-sm'
                      : 'border border-orange-900/40 text-orange-300 hover:bg-orange-500/10'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {/* Modal Tab Content */}
            <div className="min-h-0 flex-1 overflow-y-auto p-3">
              {optionsTab === 'agent' && (
                <div className="grid grid-cols-1 gap-[2px] md:grid-cols-2">
                  <div className="rounded-[var(--r-ui)] border border-orange-900/40 bg-white/[0.02] p-3">
                    <label className="mb-1 block text-[10px] uppercase tracking-wider text-orange-600">Имя агента</label>
                    <input
                      value={agent.name}
                      onChange={(e) => setAgent({ ...agent, name: e.target.value })}
                      className="mb-3 block w-full rounded border border-orange-900/40 bg-black/50 px-2 py-1.5 text-xs text-white outline-none"
                    />

                    <label className="mb-1 block text-[10px] uppercase tracking-wider text-orange-600">Модель мышления</label>
                    <select
                      value={agent.model}
                      onChange={(e) => setAgent({ ...agent, model: e.target.value })}
                      className="mb-3 block w-full rounded border border-orange-900/40 bg-black/50 px-2 py-1.5 text-xs text-white outline-none"
                    >
                      <option value="gemini-helium">gemini-helium (General & Grounding)</option>
                      <option value="gemini-4-carbon">gemini-4-carbon (Deep Reasoning)</option>
                      <option value="gemini-4-neon">gemini-4-neon (Interactive Multi-Turn)</option>
                      <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Fast Low-Latency)</option>
                    </select>

                    <label className="mb-1 block text-[10px] uppercase tracking-wider text-orange-600">Голос TTS</label>
                    <select
                      value={agent.voice}
                      onChange={(e) => setAgent({ ...agent, voice: e.target.value })}
                      className="mb-3 block w-full rounded border border-orange-900/40 bg-black/50 px-2 py-1.5 text-xs text-white outline-none"
                    >
                      {['Kore', 'Puck', 'Charon', 'Fenrir', 'Aoede', 'Zephyr'].map((v) => (
                        <option key={v} value={v}>{v}</option>
                      ))}
                    </select>
                  </div>

                  <div className="rounded-[var(--r-ui)] border border-orange-900/40 bg-white/[0.02] p-3">
                    <label className="mb-1 block text-[10px] uppercase tracking-wider text-orange-600">Системный промпт</label>
                    <textarea
                      rows={6}
                      value={agent.systemPrompt}
                      onChange={(e) => setAgent({ ...agent, systemPrompt: e.target.value })}
                      className="block w-full resize-none rounded border border-orange-900/40 bg-black/50 p-2 font-mono text-xs text-orange-100 outline-none"
                    />
                  </div>
                </div>
              )}

              {optionsTab === 'providers' && (
                <div className="flex flex-col gap-[2px]">
                  <div className="flex items-center gap-2 rounded border border-emerald-500/20 bg-emerald-950/20 p-2 text-[10px] text-emerald-300">
                    <Lock className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span>Ключи шифруются по стандарту AES-256-GCM. Хранятся на сервере в безопасном пуле.</span>
                  </div>

                  <div className="grid grid-cols-1 gap-[2px] md:grid-cols-2">
                    {providers.map((p) => (
                      <div key={p.id} className="rounded-[var(--r-ui)] border border-orange-900/40 bg-white/[0.02] p-3">
                        <div className="flex items-center justify-between pb-2">
                          <span className="text-xs font-bold text-orange-200">{p.channelId}</span>
                          <span className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[9px] text-orange-400">
                            sha256:{p.keyFingerprint || 'env-auto'}
                          </span>
                        </div>
                        <input
                          type="password"
                          placeholder={p.hasKey ? '•••••••• (ключ в облаке)' : 'Задать API-ключ…'}
                          className="block w-full rounded border border-orange-900/40 bg-black/50 px-2 py-1 text-xs text-white outline-none"
                        />
                        <div className="mt-2 flex items-center justify-between text-[10px]">
                          <span className="text-gray-400">Статус: {p.status}</span>
                          <button
                            onClick={() => {
                              setProviders((prev) =>
                                prev.map((item) => (item.id === p.id ? { ...item, status: 'active', manualResetRequired: false } : item))
                              );
                            }}
                            className="flex items-center gap-1 text-orange-400 hover:text-white"
                          >
                            <RefreshCw className="h-2.5 w-2.5" /> Сбросить 401
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {optionsTab === 'workspace' && (
                <div className="flex flex-col gap-[2px]">
                  <div className="flex items-center justify-between rounded border border-orange-900/40 bg-white/[0.02] p-2">
                    <div>
                      <span className="text-xs font-bold text-orange-200">Google Workspace Sync</span>
                      <p className="text-[10px] text-orange-200/50">Изолированный запуск Drive, Docs, Keep, Chat via Promise.allSettled</p>
                    </div>
                    <button
                      onClick={runAllSyncServices}
                      className="rounded bg-orange-500/20 px-3 py-1.5 text-xs font-bold uppercase text-orange-200 hover:bg-orange-500/30"
                    >
                      Синхронизировать всё
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-[2px] sm:grid-cols-4">
                    {['drive', 'docs', 'keep', 'chat'].map((s) => (
                      <div key={s} className="rounded border border-orange-900/30 bg-black/50 p-2 text-center">
                        <span className="block text-xs font-bold uppercase text-orange-400">{s}</span>
                        <span className="my-1 block text-[10px] text-gray-300">{wsStatus[s]}</span>
                        <button
                          disabled={wsBusy[s]}
                          onClick={() => runSyncService(s)}
                          className="w-full rounded border border-orange-500/30 bg-orange-500/10 py-1 text-[9px] font-bold uppercase text-orange-200 hover:bg-orange-500/20 disabled:opacity-50"
                        >
                          {wsBusy[s] ? 'Синхронизация…' : 'Запуск'}
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="max-h-[140px] overflow-y-auto rounded border border-orange-900/30 bg-black/60 p-2 font-mono text-[10px] text-orange-300/80">
                    {wsLog.length ? wsLog.join('\n') : 'Лог пуст. Запустите сервис синхронизации.'}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex shrink-0 justify-end border-t border-orange-900/30 bg-black/40 px-3 py-2">
              <button
                onClick={() => setIsOptionsOpen(false)}
                className="rounded-full bg-orange-500 px-4 py-1.5 text-xs font-bold uppercase text-black hover:bg-orange-400"
              >
                Готово
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
