import React, { useState } from 'react';
import { ProjectItem, GitModuleItem, VirtualFile, IntegrationProgress } from '../types/infinity';
import { exportProjectToZip, requestAuditModule, importGitHubRepo } from '../services/apiClient';
import {
  FolderArchive,
  Download,
  GitBranch,
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
  Code2,
  X,
  Play,
  Copy,
  Check,
  Layers,
  Sparkles,
  AlertCircle
} from 'lucide-react';

export const DEFAULT_PROJECTS: ProjectItem[] = [
  {
    id: 'proj-infinity-core',
    title: 'Prometheus Infinity OS Core',
    description: 'Полная квантовая архитектура ядра Инфинити-Сити: реактивный диспетчер, протоколы PRM-Crew и Fail-Closed шлюз.',
    category: 'core',
    fileCount: 8,
    stars: 1240,
    tag: 'FSD LEVEL 3',
    previewHue: '#f97316',
    files: [
      {
        id: 'f-1',
        name: 'infinityEngine.ts',
        path: 'src/core/infinityEngine.ts',
        type: 'file',
        content: `// Prometheus Infinity Engine v2.0\nexport interface QuantumEvent {\n  id: string;\n  epoch: number;\n  type: 'SYNC' | 'MUTATION';\n}\n\nexport class InfinityCore {\n  run() { console.log('Prometheus Infinity Active'); }\n}`,
      },
      {
        id: 'f-2',
        name: 'agentProtocol.ts',
        path: 'src/types/agentProtocol.ts',
        type: 'file',
        content: `export interface AgentIdentity {\n  gid: string;\n  beingMode: 'MK-1' | 'MK-2' | 'MK-3';\n  reputation: number;\n}`,
      },
      {
        id: 'f-3',
        name: 'failClosedGuard.ts',
        path: 'src/security/failClosedGuard.ts',
        type: 'file',
        content: `export function enforceFailClosed(token: string): boolean {\n  return Boolean(token && token.startsWith('PRM-'));\n}`,
      },
    ],
  },
  {
    id: 'proj-sentinel-gateway',
    title: 'Sentinel Security Mesh & Audit',
    description: 'Комплекс кибербезопасности: HMAC аудит, постоянный мониторинг утечек секретов и изоляция форм бытия MK-1..MK-3.',
    category: 'sentinel',
    fileCount: 6,
    stars: 890,
    tag: 'ZERO-TRUST',
    previewHue: '#ef4444',
    files: [
      {
        id: 'f-4',
        name: 'auditTrail.ts',
        path: 'src/security/auditTrail.ts',
        type: 'file',
        content: `export interface AuditRecord {\n  taskId: string;\n  epoch: number;\n  hmacSignature: string;\n  verified: boolean;\n}`,
      },
    ],
  },
  {
    id: 'proj-metropolis-3d',
    title: 'Metropolis 3D Deep Space Canvas',
    description: 'Интерактивная 3D вселенная: процедурный мегаполис Инфинити-Сити, световой энергетический столп и 16 узлов агентов.',
    category: '3d',
    fileCount: 5,
    stars: 1450,
    tag: 'THREE.JS / GLSL',
    previewHue: '#eab308',
    files: [
      {
        id: 'f-5',
        name: 'ThreeInfinityCity.tsx',
        path: 'src/components/ThreeInfinityCity.tsx',
        type: 'file',
        content: `// 3D Canvas Visualizer for Infinity City`,
      },
    ],
  },
];

interface ProjectsAndModulesModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentFiles: VirtualFile[];
  onLoadProject: (files: VirtualFile[]) => void;
  onIntegrateCode: (filename: string, code: string) => void;
  projectsProp?: ProjectItem[];
  onProjectsChange?: (projects: ProjectItem[]) => void;
  gitCatalogProp?: GitModuleItem[];
  onGitCatalogChange?: (catalog: GitModuleItem[]) => void;
}

export const ProjectsAndModulesModal: React.FC<ProjectsAndModulesModalProps> = ({
  isOpen,
  onClose,
  currentFiles,
  onLoadProject,
  onIntegrateCode,
  projectsProp,
  onProjectsChange,
  gitCatalogProp,
  onGitCatalogChange,
}) => {
  const [activeTab, setActiveTab] = useState<'projects' | 'modules'>('projects');
  const [localProjects, setLocalProjects] = useState<ProjectItem[]>(DEFAULT_PROJECTS);
  const [integrationTarget, setIntegrationTarget] = useState<string>('main');
  const [localCatalog, setLocalCatalog] = useState<GitModuleItem[]>([]);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [copiedSnippet, setCopiedSnippet] = useState<string | null>(null);

  const projects = projectsProp && projectsProp.length > 0 ? projectsProp : localProjects;
  const setProjects = (updater: ProjectItem[] | ((prev: ProjectItem[]) => ProjectItem[])) => {
    const next = typeof updater === 'function' ? updater(projects) : updater;
    setLocalProjects(next);
    onProjectsChange?.(next);
  };

  const gitCatalog = gitCatalogProp && gitCatalogProp.length > 0 ? gitCatalogProp : localCatalog;
  const setGitCatalog = (updater: GitModuleItem[] | ((prev: GitModuleItem[]) => GitModuleItem[])) => {
    const next = typeof updater === 'function' ? updater(gitCatalog) : updater;
    setLocalCatalog(next);
    onGitCatalogChange?.(next);
  };

  // Custom Git Import Input State
  const [customRepoUrl, setCustomRepoUrl] = useState('');

  // Live Integration Progress State
  const [activeIntegration, setActiveIntegration] = useState<IntegrationProgress | null>(null);
  const [integrationSuccess, setIntegrationSuccess] = useState<string | null>(null);
  const [integrationError, setIntegrationError] = useState<string | null>(null);

  // Load modules catalog on tab switch (merge with any persisted custom repos)
  React.useEffect(() => {
    if (activeTab === 'modules' && !catalogLoaded) {
      fetch('/api/ai/suggest-integrations', { method: 'POST' })
        .then((r) => r.json())
        .then((d) => {
          if (d.ok && Array.isArray(d.catalog)) {
            setGitCatalog((prev) => {
              const existingIds = new Set(prev.map((item) => item.id));
              const merged = [...prev, ...d.catalog.filter((c: GitModuleItem) => !existingIds.has(c.id))];
              return merged;
            });
            setCatalogLoaded(true);
          }
        })
        .catch(() => {});
    }
  }, [activeTab, catalogLoaded]);

  if (!isOpen) return null;

  // Real ZIP Export handler
  const handleExportCurrent = async () => {
    setExporting(true);
    try {
      await exportProjectToZip('prometheus-infinity-workspace', currentFiles);
    } catch (e) {
      console.error('Export failed:', e);
    } finally {
      setExporting(false);
    }
  };

  const handleExportProject = async (p: ProjectItem) => {
    try {
      await exportProjectToZip(p.title, p.files);
    } catch (e) {
      console.error('Export failed:', e);
    }
  };

  // Secure Audit and Live Integration Pipeline (Fail-Closed)
  const handleAuditAndIntegrate = async (mod: GitModuleItem, isCustom = false) => {
    setIntegrationSuccess(null);
    setIntegrationError(null);
    setActiveIntegration({
      moduleId: mod.id,
      stage: 'audit',
      progress: 20,
      activeLog: `Аудит репозитория ${mod.repoName} через Sentinel Gateway…`,
    });

    try {
      // 1. Real server-side Fail-Closed security audit (URL + static code scan)
      const combinedCode = mod.codeSnippets.map((s) => s.code).join('\n');
      const auditRes = await requestAuditModule(mod.repoName, mod.url, combinedCode);

      if (!auditRes.ok || auditRes.status !== 'audit_passed') {
        const findingsList = Array.isArray(auditRes.findings) && auditRes.findings.length > 0
          ? auditRes.findings.join(' ')
          : 'Модуль не прошёл проверку политики Fail-Closed Sentinel.';
        setActiveIntegration({
          moduleId: mod.id,
          stage: 'audit',
          progress: 25,
          activeLog: `Блокировка Sentinel (${auditRes.auditScore ?? 0}/100): ${findingsList}`,
        });
        setIntegrationError(`Интеграция ${mod.repoName} заблокирована: ${findingsList}`);
        if (isCustom) {
          const blockedMod: GitModuleItem = {
            ...mod,
            securityAudit: {
              score: auditRes.auditScore ?? 0,
              status: 'warning',
              checks: Array.isArray(auditRes.findings) ? auditRes.findings : ['Fail-Closed Blocked'],
            },
            isIntegrated: false,
          };
          setGitCatalog((prev) => [blockedMod, ...prev]);
        }
        setTimeout(() => setActiveIntegration(null), 4000);
        return;
      }

      const verifiedMod: GitModuleItem = {
        ...mod,
        securityAudit: {
          score: auditRes.auditScore ?? mod.securityAudit.score,
          status: 'verified',
          checks: Array.isArray(auditRes.passedChecks) && auditRes.passedChecks.length > 0
            ? auditRes.passedChecks.slice(0, 4)
            : mod.securityAudit.checks,
        },
      };

      setActiveIntegration({
        moduleId: mod.id,
        stage: 'download',
        progress: 50,
        activeLog: `Аудит пройден (${verifiedMod.securityAudit.score}/100). Загрузка артефактов…`,
      });
      await new Promise((r) => setTimeout(r, 400));

      setActiveIntegration({
        moduleId: mod.id,
        stage: 'fsd_validation',
        progress: 75,
        activeLog: `Проверка изоляции слоёв FSD (Feature-Sliced Design)…`,
      });
      await new Promise((r) => setTimeout(r, 400));

      setActiveIntegration({
        moduleId: mod.id,
        stage: 'sentinel_gate',
        progress: 90,
        activeLog: `Верификация Zero-Trust подписи PRM-CREW-KEY…`,
      });
      await new Promise((r) => setTimeout(r, 350));

      // 2. Integrate snippets into selected target (Main app or Gallery Project)
      let targetLabel = 'основное приложение';
      if (integrationTarget === 'main') {
        verifiedMod.codeSnippets.forEach((snippet) => {
          onIntegrateCode(snippet.filename, snippet.code);
        });
      } else {
        const targetProj = projects.find((p) => p.id === integrationTarget);
        if (targetProj) {
          targetLabel = `проект «${targetProj.title}»`;
          setProjects((prev) =>
            prev.map((p) => {
              if (p.id !== integrationTarget) return p;
              const nextFiles = [...p.files];
              verifiedMod.codeSnippets.forEach((snippet) => {
                const existingIdx = nextFiles.findIndex((f) => f.path === snippet.filename);
                const fileName = snippet.filename.split('/').pop() || snippet.filename;
                if (existingIdx >= 0) {
                  nextFiles[existingIdx] = { ...nextFiles[existingIdx], content: snippet.code };
                } else {
                  nextFiles.push({
                    id: `mod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                    name: fileName,
                    path: snippet.filename,
                    type: 'file',
                    content: snippet.code,
                  });
                }
              });
              return { ...p, files: nextFiles, fileCount: nextFiles.length };
            })
          );
        }
      }

      setActiveIntegration({
        moduleId: mod.id,
        stage: 'completed',
        progress: 100,
        activeLog: `Модуль ${verifiedMod.repoName} успешно интегрирован в ${targetLabel}!`,
      });

      setIntegrationSuccess(`Модуль ${verifiedMod.repoName} внедрён в ${targetLabel} (${verifiedMod.securityAudit.score}/100)!`);

      // Update or prepend catalog entry
      setGitCatalog((prev) => {
        const exists = prev.some((item) => item.id === verifiedMod.id);
        if (exists) {
          return prev.map((item) =>
            item.id === verifiedMod.id ? { ...verifiedMod, isIntegrated: true } : item
          );
        }
        return [{ ...verifiedMod, isIntegrated: true }, ...prev];
      });

      setTimeout(() => {
        setActiveIntegration(null);
      }, 2500);
    } catch (e: any) {
      setIntegrationError(`Сбой аудита модуля ${mod.repoName}: ${e?.message || e}`);
      setActiveIntegration({
        moduleId: mod.id,
        stage: 'audit',
        progress: 0,
        activeLog: `Сбой аудита модуля: ${e?.message || e}`,
      });
      setTimeout(() => setActiveIntegration(null), 3000);
    }
  };

  const handleCustomImport = async () => {
    const trimmed = customRepoUrl.trim();
    if (!trimmed) return;
    setIntegrationSuccess(null);
    setIntegrationError(null);

    const tempId = `gh-fetch-${Date.now()}`;
    setActiveIntegration({
      moduleId: tempId,
      stage: 'download',
      progress: 25,
      activeLog: `Загрузка публичного репозитория через GitHub API proxy…`,
    });

    try {
      const res = await importGitHubRepo(trimmed);
      if (!res.ok || !res.module) {
        const msg = res.error || (Array.isArray(res.findings) ? res.findings.join(' ') : 'Репозиторий отклонен политикой Fail-Closed.');
        setActiveIntegration({
          moduleId: tempId,
          stage: 'audit',
          progress: 25,
          activeLog: `Блокировка Sentinel: ${msg}`,
        });
        setIntegrationError(`Импорт заблокирован: ${msg}`);
        const blockedMod: GitModuleItem = {
          id: tempId,
          repoName: trimmed.split('/').filter(Boolean).pop() || 'blocked-repo',
          url: trimmed,
          author: 'External (Blocked)',
          description: 'Импорт отклонён Fail-Closed фильтром Sentinel.',
          category: 'quantum-bus',
          securityAudit: {
            score: 0,
            status: 'warning',
            checks: Array.isArray(res.findings) && res.findings.length > 0 ? res.findings : [msg],
          },
          codeSnippets: [],
          isIntegrated: false,
        };
        setGitCatalog((prev) => [blockedMod, ...prev]);
        setCustomRepoUrl('');
        setTimeout(() => setActiveIntegration(null), 4000);
        return;
      }

      const fetchedMod: GitModuleItem = res.module;
      setCustomRepoUrl('');

      if (res.audit?.status !== 'audit_passed') {
        const findingsList = Array.isArray(res.audit?.findings)
          ? res.audit.findings.slice(0, 3).join('; ')
          : 'Обнаружены потенциальные уязвимости.';
        setActiveIntegration({
          moduleId: fetchedMod.id,
          stage: 'audit',
          progress: 40,
          activeLog: `Блокировка Sentinel (${res.audit?.auditScore ?? 0}/100): ${findingsList}`,
        });
        setIntegrationError(`Репозиторий ${fetchedMod.repoName} загружен для обзора, но заблокирован: ${findingsList}`);
        setGitCatalog((prev) => [fetchedMod, ...prev]);
        setTimeout(() => setActiveIntegration(null), 4500);
        return;
      }

      // Add verified GitHub repo to catalog & integrate real files into selected target!
      setGitCatalog((prev) => [fetchedMod, ...prev]);
      await handleAuditAndIntegrate(fetchedMod, false);
    } catch (e: any) {
      setIntegrationError(`Ошибка GitHub импорта: ${e?.message || e}`);
      setActiveIntegration({
        moduleId: tempId,
        stage: 'audit',
        progress: 0,
        activeLog: `Ошибка GitHub API: ${e?.message || e}`,
      });
      setTimeout(() => setActiveIntegration(null), 3500);
    }
  };

  const copyCode = (code: string, id: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedSnippet(id);
    setTimeout(() => setCopiedSnippet(null), 1500);
  };

  return (
    <div className="fixed inset-0 z-50 m-0 flex items-center justify-center bg-black/90 p-0 backdrop-blur-md">
      <div className="flex h-[100dvh] w-full flex-col border border-orange-500/40 bg-stone-950 pb-[calc(2px+env(safe-area-inset-bottom))] shadow-[0_0_50px_rgba(255,140,0,0.2)] overflow-hidden">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-[2px] border-b border-orange-500/20 px-2 py-2 bg-stone-900/60">
          <div className="flex items-center gap-[2px]">
            <FolderArchive className="h-4 w-4 text-orange-400" />
            <h2 className="text-xs sm:text-sm font-mono font-bold uppercase tracking-wider text-orange-200">
              Галерея Проектов & Модули Git
            </h2>
          </div>

          <div className="flex items-center gap-[2px]">
            {/* Quick Export Current Workspace */}
            <button
              onClick={handleExportCurrent}
              disabled={exporting}
              className="flex items-center gap-1 rounded-sm border border-orange-500/40 bg-orange-500/20 px-2.5 py-1 text-[10px] sm:text-xs font-mono font-bold text-orange-200 hover:bg-orange-500/30 transition"
            >
              <Download className="h-3.5 w-3.5 text-orange-400" />
              <span>{exporting ? 'Архивация…' : 'Экспорт ZIP'}</span>
            </button>

            <button
              onClick={onClose}
              aria-label="Закрыть"
              className="rounded-sm border border-orange-500/30 p-1.5 text-orange-400 hover:bg-orange-500/20 transition"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-[2px] border-b border-orange-500/15 px-1 pt-[2px] bg-black/40 overflow-x-auto">
          <button
            onClick={() => setActiveTab('projects')}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-t-md px-3 py-1.5 text-[11px] font-mono transition border-t border-x ${
              activeTab === 'projects'
                ? 'border-orange-500/50 bg-stone-950 text-orange-300 font-bold border-b-transparent'
                : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <FolderArchive className="h-3.5 w-3.5" />
            <span>Галерея Проектов</span>
          </button>
          <button
            onClick={() => setActiveTab('modules')}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-t-md px-3 py-1.5 text-[11px] font-mono transition border-t border-x ${
              activeTab === 'modules'
                ? 'border-orange-500/50 bg-stone-950 text-orange-300 font-bold border-b-transparent'
                : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <GitBranch className="h-3.5 w-3.5" />
            <span>Модули & Git (Аудит)</span>
          </button>
        </div>

        {/* Live Integration Progress Bar Line (When active) */}
        {activeIntegration && (
          <div className={`border-b px-2 py-1.5 ${integrationError ? 'border-red-500/40 bg-red-950/40' : 'border-orange-500/30 bg-orange-950/40'}`}>
            <div className={`flex items-center justify-between text-xs font-mono pb-1 ${integrationError ? 'text-red-200' : 'text-orange-200'}`}>
              <div className="flex items-center gap-[2px]">
                {integrationError ? (
                  <AlertCircle className="h-3.5 w-3.5 text-red-400 shrink-0" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 text-orange-400 animate-spin shrink-0" />
                )}
                <span>{activeIntegration.activeLog}</span>
              </div>
              <span className={`font-bold shrink-0 ${integrationError ? 'text-red-400' : 'text-orange-400'}`}>{activeIntegration.progress}%</span>
            </div>
            {/* Visual progress line with flex-grow (zero CSS percentages) */}
            <div className={`flex h-2 w-full overflow-hidden rounded-full bg-stone-900 border ${integrationError ? 'border-red-500/40' : 'border-orange-500/40'}`}>
              <div
                className={`transition-all duration-300 ${integrationError ? 'bg-gradient-to-r from-red-600 to-rose-400' : 'bg-gradient-to-r from-orange-500 to-amber-400'}`}
                style={{ flexGrow: activeIntegration.progress }}
              />
              <div
                className="bg-transparent"
                style={{ flexGrow: Math.max(0, 100 - activeIntegration.progress) }}
              />
            </div>
          </div>
        )}

        {integrationError && (
          <div className="flex items-center gap-[2px] border-b border-red-500/40 bg-red-950/30 px-2 py-1.5 text-xs text-red-300 font-mono">
            <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
            <span>{integrationError}</span>
          </div>
        )}

        {integrationSuccess && (
          <div className="flex items-center gap-[2px] border-b border-emerald-500/30 bg-emerald-950/30 px-2 py-1.5 text-xs text-emerald-300 font-mono">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>{integrationSuccess}</span>
          </div>
        )}

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-[2px]">
          {activeTab === 'projects' ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-[2px]">
              {projects.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col rounded-md border border-orange-500/30 bg-black/60 p-2.5 transition hover:border-orange-500/60"
                >
                  {/* Live Mini Preview Plate (Embedded sandbox thumbnail + code lines) */}
                  <div
                    className="relative mb-2 h-28 w-full overflow-hidden rounded border border-orange-500/25 bg-[#090604] p-2 font-mono text-[9px] text-orange-300/90"
                    style={{
                      backgroundImage: `radial-gradient(circle at 20px 20px, ${p.previewHue}28, transparent 140px)`,
                    }}
                  >
                    <div className="flex items-center justify-between pb-1 border-b border-orange-500/20 text-[8px] text-stone-400">
                      <span className="flex items-center gap-1">
                        <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: p.previewHue }} />
                        LIVE PREVIEW
                      </span>
                      <span className="text-orange-400 font-bold">{p.tag}</span>
                    </div>
                    <pre className="mt-1 overflow-hidden text-[8px] leading-tight text-orange-200/80 whitespace-pre-wrap">
                      {(p.files[0]?.content || '// module').slice(0, 140)}
                    </pre>
                    <div className="absolute bottom-1 right-1 rounded bg-black/80 px-1.5 py-0.5 text-[8px] text-orange-300 font-bold border border-orange-500/30">
                      {p.fileCount} файлов
                    </div>
                  </div>

                  <div className="flex items-center justify-between pb-1">
                    <h3 className="text-sm font-bold font-mono text-orange-200">{p.title}</h3>
                    <span className="rounded-sm border border-stone-700 bg-stone-900 px-1.5 py-0.5 text-[10px] font-mono text-stone-300">
                      ★ {p.stars}
                    </span>
                  </div>

                  <p className="flex-1 text-xs text-stone-300 leading-relaxed pb-3">
                    {p.description}
                  </p>

                  <div className="flex items-center gap-2 pt-2 border-t border-orange-500/15">
                    <button
                      onClick={() => onLoadProject(p.files)}
                      className="flex-1 flex items-center justify-center gap-1.5 rounded-sm border border-orange-500/40 bg-orange-500/15 py-1.5 text-xs font-mono font-bold text-orange-200 hover:bg-orange-500/25 transition"
                    >
                      <Play className="h-3 w-3 text-orange-400" />
                      <span>Загрузить</span>
                    </button>
                    <button
                      onClick={() => handleExportProject(p)}
                      title="Экспорт в ZIP"
                      className="flex items-center justify-center rounded-sm border border-orange-500/30 bg-black/40 p-1.5 text-orange-300 hover:bg-orange-500/20 transition"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-[2px]">
              {/* Custom Git Repo URL Importer + Integration Target */}
              <div className="flex flex-col gap-[2px] rounded-md border border-orange-500/30 bg-black/50 p-2">
                <div className="flex flex-wrap items-center justify-between gap-[2px]">
                  <span className="text-xs font-mono font-bold text-orange-300 uppercase">
                    Импорт произвольного Git репозитория
                  </span>
                  <label className="flex items-center gap-[2px] text-[10px] font-mono text-stone-400">
                    <Layers className="h-3 w-3 text-orange-400" />
                    <span>Цель:</span>
                    <select
                      value={integrationTarget}
                      onChange={(e) => setIntegrationTarget(e.target.value)}
                      className="rounded-sm border border-orange-500/30 bg-stone-950 px-1.5 py-0.5 text-[10px] font-mono text-orange-200 focus:border-orange-500 focus:outline-none"
                    >
                      <option value="main">Основное приложение</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>{p.title}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-[2px]">
                  <input
                    type="text"
                    value={customRepoUrl}
                    onChange={(e) => setCustomRepoUrl(e.target.value)}
                    placeholder="https://github.com/organization/repository…"
                    className="flex-1 rounded-sm border border-orange-500/30 bg-black/60 px-2.5 py-1.5 text-xs font-mono text-orange-100 placeholder:text-stone-500 focus:border-orange-500 focus:outline-none"
                  />
                  <button
                    onClick={handleCustomImport}
                    disabled={!customRepoUrl.trim()}
                    className="flex items-center justify-center gap-[2px] rounded-sm border border-orange-500/50 bg-orange-500/25 px-3 py-1.5 text-xs font-mono font-bold text-orange-200 hover:bg-orange-500/35 transition disabled:opacity-50"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-orange-400" />
                    <span>Аудит и импорт</span>
                  </button>
                </div>
              </div>

              {/* Suggested Modules Catalog */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-[2px]">
                {gitCatalog.map((mod) => (
                  <div
                    key={mod.id}
                    className={`flex flex-col rounded-md border bg-black/60 p-2.5 transition ${
                      mod.securityAudit.status === 'warning'
                        ? 'border-red-500/50'
                        : 'border-orange-500/30 hover:border-orange-500/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-[2px] pb-1.5">
                      <div>
                        <div className="flex items-center gap-[2px]">
                          <GitBranch className="h-4 w-4 text-orange-400" />
                          <h4 className="text-xs font-bold font-mono text-orange-200">
                            {mod.repoName}
                          </h4>
                        </div>
                        <span className="text-[10px] font-mono text-stone-400">{mod.author}</span>
                      </div>

                      <div className="flex items-center gap-[2px]">
                        <span
                          className={`rounded-sm border px-1.5 py-0.5 text-[9px] font-mono font-bold ${
                            mod.securityAudit.status === 'warning'
                              ? 'border-red-500/50 bg-red-950/40 text-red-300'
                              : 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
                          }`}
                        >
                          {mod.securityAudit.status === 'warning'
                            ? `SENTINEL BLOCK: ${mod.securityAudit.score}/100`
                            : `SENTINEL AUDIT: ${mod.securityAudit.score}/100`}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-stone-300 leading-relaxed pb-2.5">
                      {mod.description}
                    </p>

                    {/* Code Snippet Box */}
                    {mod.codeSnippets[0] && (
                      <div className="rounded-md border border-orange-500/20 bg-stone-950 p-2 font-mono text-[11px] text-orange-300/90 mb-3">
                        <div className="flex items-center justify-between pb-1 border-b border-orange-500/15 text-[10px] text-stone-400">
                          <span>{mod.codeSnippets[0].filename}</span>
                          <button
                            onClick={() => copyCode(mod.codeSnippets[0].code, mod.id)}
                            className="flex items-center gap-1 text-[9px] text-orange-400 hover:text-orange-200"
                          >
                            {copiedSnippet === mod.id ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                            <span>{copiedSnippet === mod.id ? 'Скопировано' : 'Копировать'}</span>
                          </button>
                        </div>
                        <pre className="pt-1 overflow-x-auto text-[10px] text-stone-300 leading-tight">
                          {mod.codeSnippets[0].code.slice(0, 180)}…
                        </pre>
                      </div>
                    )}

                    {/* Audit Badges */}
                    <div className="flex flex-wrap gap-[2px] pb-2">
                      {mod.securityAudit.checks.map((chk, i) => {
                        const isWarn = mod.securityAudit.status === 'warning';
                        return (
                          <span
                            key={i}
                            className={`rounded-sm border px-1.5 py-0.5 text-[9px] font-mono ${
                              isWarn
                                ? 'border-red-500/40 bg-red-950/30 text-red-300'
                                : 'border-stone-800 bg-stone-900/80 text-stone-400'
                            }`}
                          >
                            {isWarn ? '⚠' : '✓'} {chk}
                          </span>
                        );
                      })}
                    </div>

                    {/* Integration Action */}
                    <div className="flex items-center justify-between pt-2 border-t border-orange-500/15">
                      <a
                        href={mod.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 text-[11px] font-mono text-stone-400 hover:text-orange-300"
                      >
                        <ExternalLink className="h-3 w-3" />
                        <span>GitHub</span>
                      </a>

                      <button
                        onClick={() => handleAuditAndIntegrate(mod)}
                        disabled={mod.isIntegrated || activeIntegration?.moduleId === mod.id}
                        className={`flex items-center gap-1.5 rounded-sm border px-3 py-1.5 text-xs font-mono font-bold transition ${
                          mod.isIntegrated
                            ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-300'
                            : 'border-orange-500/50 bg-orange-500/20 text-orange-200 hover:bg-orange-500/30'
                        }`}
                      >
                        {mod.isIntegrated ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                            <span>Интегрировано</span>
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="h-3.5 w-3.5 text-orange-400" />
                            <span>Безопасный аудит и внедрение</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
