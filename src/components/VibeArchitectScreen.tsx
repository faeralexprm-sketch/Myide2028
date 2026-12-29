import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  ChevronLeft, Grid3x3, Star, Flame, Lightbulb, Search, Building2, GitBranch,
  LayoutGrid, Boxes, Database, Send, Copy, Check, Sparkles
} from 'lucide-react';
import { sendChatMessage } from '../services/apiClient';
import { EmberBackdrop } from './LandingScreen';

interface VibeArchitectProps {
  onBack: () => void;
}

const CAT_ICON: Record<string, any> = {
  'Архитектура': Building2,
  'Роутинг': GitBranch,
  'UI': LayoutGrid,
  'Состояние': Boxes,
  'Данные': Database,
};

const PATTERNS = [
  { cat: 'Архитектура', name: 'Feature-Sliced Design (FSD)', desc: 'Слои: app, pages, features, entities, shared для масштабируемых систем' },
  { cat: 'Роутинг', name: 'Next.js App Router', desc: 'Файловый роутинг, вложенные layouts, серверные экшены и streaming' },
  { cat: 'UI', name: 'Atomic Design', desc: 'Композиция интерфейса: atoms -> molecules -> organisms -> templates' },
  { cat: 'Архитектура', name: 'Clean Architecture & Hexagonal', desc: 'Зависимости направлены внутрь, к ядру домена и портам адаптеров' },
  { cat: 'Состояние', name: 'State Machine (XState)', desc: 'Конечные автоматы и строгие состояния без некорректных переходов' },
  { cat: 'Данные', name: 'Repository Pattern', desc: 'Абстракция доступа к базе данных и внешним поставщикам API' },
  { cat: 'UI', name: 'Container / Presenter', desc: 'Четкое разделение бизнес-логики и чистого рендеринга представления' },
  { cat: 'Данные', name: 'BFF (Backend for Frontend)', desc: 'Специализированный API-слой под нужды конкретного клиентского интерфейса' },
];

const SNIPPETS = [
  {
    t: 'Server Component Streaming',
    lang: 'tsx',
    code: `import { Suspense } from 'react';\n\nexport default async function InfinityPage() {\n  return (\n    <Suspense fallback={<LoadingPillar />}>\n      <AsyncCityData />\n    </Suspense>\n  );\n}`,
  },
  {
    t: 'Zero-Trust Policy Gate',
    lang: 'ts',
    code: `export function evaluatePolicy(action: string, actor: Actor): 'allow' | 'deny' | 'ask_user' {\n  if (!actor.verified) return 'deny';\n  if (action === 'deploy_prod') return 'ask_user';\n  return 'allow';\n}`,
  },
  {
    t: 'Feature-Sliced Slice Export',
    lang: 'ts',
    code: `// features/telemetry/index.ts\nexport { TelemetryPanel } from './ui/TelemetryPanel';\nexport { useTelemetryStream } from './model/useTelemetryStream';`,
  },
];

export const VibeArchitectScreen: React.FC<VibeArchitectProps> = ({ onBack }) => {
  const [tab, setTab] = useState<'home' | 'patterns' | 'ai' | 'snippets' | 'settings'>('home');
  const [query, setQuery] = useState('');
  const [activeCat, setActiveCat] = useState('Все');
  const [aiInput, setAiInput] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [favs, setFavs] = useState<string[]>(['Feature-Sliced Design (FSD)']);
  const [aiMsgs, setAiMsgs] = useState([
    {
      s: 'bot',
      t: 'AI-Архитектор Prometheus активен. Задайте вопрос по паттернам, рекурсивной архитектуре или защищенному контуру Инфинити-Сити.',
    },
  ]);
  const chatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: 'smooth' });
  }, [aiMsgs]);

  const toggleFav = (name: string) =>
    setFavs((f) => (f.includes(name) ? f.filter((x) => x !== name) : [...f, name]));

  const cats = ['Все', ...Array.from(new Set(PATTERNS.map((p) => p.cat)))];
  const filtered = useMemo(
    () =>
      PATTERNS.filter(
        (p) =>
          (activeCat === 'Все' || p.cat === activeCat) &&
          (p.name.toLowerCase().includes(query.toLowerCase()) ||
            p.desc.toLowerCase().includes(query.toLowerCase()))
      ),
    [query, activeCat]
  );

  const askAI = async (q: string) => {
    const clean = String(q || '').trim();
    if (!clean || aiBusy) return;
    setAiMsgs((m) => [...m, { s: 'user', t: clean }]);
    setAiBusy(true);

    try {
      const res = await sendChatMessage(clean, {
        systemInstruction:
          'Ты — AI-Архитектор проекта Prometheus: Infinity. Отвечай экспертно, лаконично, с фокусом на Zero Trust, чистую архитектуру и высокую производительность.',
        enableSearch: true,
      });
      setAiMsgs((m) => [...m, { s: 'bot', t: res.text }]);
    } catch (err: any) {
      setAiMsgs((m) => [...m, { s: 'bot', t: `Ошибка AI: ${err?.message || 'сбой сети'}` }]);
    } finally {
      setAiBusy(false);
    }
  };

  const copySnippet = async (title: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(title);
      setTimeout(() => setCopiedId((c) => (c === title ? null : c)), 1400);
    } catch (_) {}
  };

  return (
    <div className="relative m-0 flex flex-1 flex-col overflow-hidden bg-[#050403] p-0 font-sans text-white" style={{ height: '100dvh' }}>
      <EmberBackdrop />

      {/* Header (0px edges, 2px gaps) */}
      <header className="relative z-10 flex h-[clamp(42px,6dvh,52px)] shrink-0 items-center justify-between border-b border-orange-900/35 bg-black/70 px-2 backdrop-blur-md">
        <div className="flex items-center gap-1.5">
          <button
            onClick={onBack}
            className="flex h-[36px] w-[36px] items-center justify-center rounded-lg text-orange-400 hover:bg-orange-500/10"
            title="Назад"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div>
            <span className="block text-[8px] font-extrabold uppercase tracking-[0.3em] text-orange-600">
              Prometheus · Architecture
            </span>
            <span className="block text-xs font-extrabold uppercase tracking-[0.2em] text-orange-200">
              Vibe Architect Studio
            </span>
          </div>
        </div>

        {/* Quick Tabs in Header */}
        <div className="flex gap-[2px]">
          {[
            { id: 'home', label: 'Главная' },
            { id: 'patterns', label: 'Паттерны' },
            { id: 'ai', label: 'AI Чат' },
            { id: 'snippets', label: 'Сниппеты' },
          ].map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setTab(id as any)}
              className={`rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider transition ${
                tab === id
                  ? 'bg-orange-500 text-black shadow-sm'
                  : 'border border-orange-900/40 text-orange-300 hover:bg-orange-500/10'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      {/* Body Content */}
      <div className="relative z-10 min-h-0 flex-1 overflow-y-auto px-2 pb-[calc(2px+env(safe-area-inset-bottom))] pt-2">
        {tab === 'home' && (
          <div className="flex flex-col gap-[2px]">
            {/* Stats row */}
            <div className="grid grid-cols-2 gap-[2px]">
              <div className="rounded-[var(--r-ui)] border border-orange-900/40 bg-[#120a05]/80 p-3">
                <Grid3x3 className="float-right h-4 w-4 text-orange-500" />
                <span className="block text-2xl font-extrabold text-white">{PATTERNS.length}</span>
                <span className="text-[9px] font-bold uppercase tracking-wider text-orange-400">Паттернов в каталоге</span>
              </div>
              <div className="rounded-[var(--r-ui)] border border-orange-900/40 bg-[#120a05]/80 p-3">
                <Star className="float-right h-4 w-4 text-orange-500" />
                <span className="block text-2xl font-extrabold text-white">{favs.length}</span>
                <span className="text-[9px] font-bold uppercase tracking-wider text-orange-400">Избранных архитектур</span>
              </div>
            </div>

            {/* Tip of Day Card */}
            <div className="relative overflow-hidden rounded-[var(--r-ui)] border border-orange-500/40 bg-gradient-to-r from-orange-950/40 to-black/60 p-3.5 shadow-sm">
              <Flame className="absolute -right-2 -top-2 h-14 w-14 text-orange-500/10" />
              <div className="flex items-center gap-1.5 text-xs font-bold text-orange-400">
                <Lightbulb className="h-4 w-4" />
                <span>Архитектурный инвариант дня</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-orange-100/90">
                Server Component по умолчанию. Интерактивные хуки <b className="text-orange-400">"use client"</b> — строго изолированно там, где требуются события DOM и локальное состояние.
              </p>
            </div>

            {/* Featured Patterns */}
            <span className="mt-2 block text-[10px] font-extrabold uppercase tracking-widest text-orange-400">
              Рекомендуемые паттерны
            </span>
            <div className="grid grid-cols-1 gap-[2px] md:grid-cols-2">
              {PATTERNS.slice(0, 4).map((p) => {
                const Icon = CAT_ICON[p.cat] || Building2;
                return (
                  <div
                    key={p.name}
                    onClick={() => {
                      setTab('ai');
                      askAI(`Объясни архитектурный паттерн "${p.name}" и как его применить в Prometheus Infinity.`);
                    }}
                    className="flex cursor-pointer items-center gap-2.5 rounded-[var(--r-ui)] border border-white/5 bg-white/[0.02] p-2.5 transition hover:border-orange-500/40 hover:bg-orange-500/10"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-orange-500/30 bg-orange-950/20 text-orange-400">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block text-[8px] font-bold uppercase tracking-wider text-orange-500">{p.cat}</span>
                      <span className="block truncate text-xs font-bold text-white">{p.name}</span>
                      <span className="block truncate text-[10px] text-gray-400">{p.desc}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'patterns' && (
          <div className="flex flex-col gap-[2px]">
            {/* Search Input */}
            <div className="flex items-center gap-2 rounded-full border border-orange-500/40 bg-black/60 px-3 py-1.5">
              <Search className="h-4 w-4 text-orange-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Поиск по архитектурной матрице…"
                className="min-w-0 flex-1 bg-transparent text-xs text-white outline-none placeholder:text-gray-500"
              />
            </div>

            {/* Category Pills */}
            <div className="flex gap-[2px] overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {cats.map((c) => (
                <button
                  key={c}
                  onClick={() => setActiveCat(c)}
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[9px] font-bold uppercase transition ${
                    activeCat === c ? 'bg-orange-500 text-black shadow-sm' : 'border border-orange-900/40 text-orange-200 hover:bg-orange-950/20'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            {/* Patterns Grid */}
            <div className="grid grid-cols-1 gap-[2px] md:grid-cols-2">
              {filtered.map((p) => {
                const Icon = CAT_ICON[p.cat] || Building2;
                const isFav = favs.includes(p.name);
                return (
                  <div
                    key={p.name}
                    className="flex items-center gap-2.5 rounded-[var(--r-ui)] border border-white/5 bg-white/[0.02] p-2.5 transition hover:border-orange-500/40 hover:bg-orange-500/5"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-orange-500/30 bg-orange-950/20 text-orange-400">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block text-[8px] font-bold uppercase tracking-wider text-orange-500">{p.cat}</span>
                      <span className="block text-xs font-bold text-white">{p.name}</span>
                      <span className="block text-[10px] text-gray-400">{p.desc}</span>
                    </div>
                    <button
                      onClick={() => toggleFav(p.name)}
                      className={`p-1.5 ${isFav ? 'text-orange-400' : 'text-gray-600 hover:text-gray-400'}`}
                    >
                      <Star className="h-4 w-4" fill={isFav ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'ai' && (
          <div className="flex h-full flex-col gap-[2px]">
            {/* Chat Messages */}
            <div ref={chatRef} className="flex min-h-0 flex-1 flex-col gap-[2px] overflow-y-auto px-1">
              {aiMsgs.map((m, i) => (
                <div key={i} className={`flex ${m.s === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[min(88vw,680px)] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                      m.s === 'user'
                        ? 'rounded-br-sm border border-orange-500/40 bg-orange-600/20 text-orange-50'
                        : 'rounded-bl-sm border border-white/10 bg-white/[0.03] text-gray-200'
                    }`}
                  >
                    {m.t}
                  </div>
                </div>
              ))}
              {aiBusy && (
                <div className="flex items-center gap-2 text-xs text-orange-400">
                  <Sparkles className="h-3.5 w-3.5 animate-spin" />
                  <span>AI-Архитектор анализирует модель…</span>
                </div>
              )}
            </div>

            {/* Quick Prompts */}
            <div className="flex flex-wrap gap-[2px] pt-1">
              {['FSD vs Clean Arch?', 'Защита от DOM XSS', 'Оптимизация Three.js'].map((q) => (
                <button
                  key={q}
                  onClick={() => askAI(q)}
                  className="rounded-full border border-orange-500/30 bg-orange-950/20 px-2.5 py-0.5 text-[10px] text-orange-200 hover:bg-orange-500/20"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Chat Input */}
            <div className="flex items-center gap-[2px] rounded-full border border-orange-500/40 bg-black/60 p-[2px]">
              <input
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const q = aiInput;
                    setAiInput('');
                    askAI(q);
                  }
                }}
                placeholder="Задать вопрос AI-Архитектору…"
                className="min-w-0 flex-1 bg-transparent px-3 py-1.5 text-xs text-white outline-none placeholder:text-gray-500"
              />
              <button
                disabled={aiBusy}
                onClick={() => {
                  const q = aiInput;
                  setAiInput('');
                  askAI(q);
                }}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-orange-500 text-black hover:bg-orange-400 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {tab === 'snippets' && (
          <div className="flex flex-col gap-[2px]">
            <div className="grid grid-cols-1 gap-[2px] lg:grid-cols-2">
              {SNIPPETS.map((s) => (
                <div key={s.t} className="overflow-hidden rounded-[var(--r-ui)] border border-orange-900/40 bg-black/50">
                  <div className="flex items-center justify-between border-b border-orange-950/30 bg-[#0d0905] px-3 py-2">
                    <span className="text-xs font-bold text-orange-200">{s.t}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[9px] uppercase text-orange-400">{s.lang}</span>
                      <button
                        onClick={() => copySnippet(s.t, s.code)}
                        className="flex items-center gap-1 rounded bg-orange-500/20 px-2 py-0.5 text-[9px] font-bold uppercase text-orange-200 hover:bg-orange-500/30"
                      >
                        {copiedId === s.t ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                        <span>{copiedId === s.t ? 'Скопировано' : 'Копировать'}</span>
                      </button>
                    </div>
                  </div>
                  <pre className="overflow-x-auto p-3 font-mono text-[11px] leading-relaxed text-orange-200/90">
                    {s.code}
                  </pre>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
