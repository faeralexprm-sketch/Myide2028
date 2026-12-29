import React, { useEffect, useState } from 'react';
import { ShieldCheck, Radio } from 'lucide-react';
import { EmberBackdrop, FireSparks } from './LandingScreen';

interface PrometheusLoaderProps {
  label?: string;
  durationMs?: number;
  onComplete: () => void;
}

const BOOT_STAGES = [
  'Инициализация ядра Prometheus Infinity OS',
  'Синхронизация SpacetimeDB WebSocket Hub',
  'Проверка контуров Sentinel Fail-Closed',
  'Подключение к рабочему пространству Этерна',
];

export const PrometheusLoader: React.FC<PrometheusLoaderProps> = ({
  label = 'Запуск Инфинити-Сити',
  durationMs = 1100,
  onComplete,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [progress, setProgress] = useState(14);

  useEffect(() => {
    const start = Date.now();
    const interval = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const ratio = Math.min(1, elapsed / durationMs);
      const nextProgress = Math.round(14 + ratio * 86);
      setProgress(nextProgress);
      setStepIndex(Math.min(BOOT_STAGES.length - 1, Math.floor(ratio * BOOT_STAGES.length)));
      if (ratio >= 1) {
        window.clearInterval(interval);
        onComplete();
      }
    }, 40);

    return () => window.clearInterval(interval);
  }, [durationMs, onComplete]);

  return (
    <div
      className="fixed inset-0 z-[220] m-0 flex flex-col items-center justify-center overflow-hidden bg-[#070402] p-0 text-white"
      data-testid="prometheus-loader"
    >
      <EmberBackdrop />
      <FireSparks count={20} />

      <div className="relative z-10 flex w-[min(360px,92vw)] flex-col items-center gap-4 px-4 text-center">
        {/* Concentric Amber Core Ring */}
        <div className="relative flex h-[92px] w-[92px] items-center justify-center">
          <div className="absolute inset-0 rounded-full border border-orange-500/25 shadow-[0_0_40px_rgba(255,120,20,0.35)]" />
          <div
            className="absolute inset-[6px] rounded-full border-2 border-transparent border-t-orange-400 border-r-amber-500/70"
            style={{ animation: 'promSpin 1.15s linear infinite' }}
          />
          <div
            className="absolute inset-[16px] rounded-full border border-orange-300/30 border-b-orange-500/80"
            style={{ animation: 'promSpinRev 1.9s linear infinite' }}
          />
          <div className="flex h-[38px] w-[38px] items-center justify-center rounded-full border border-orange-500/60 bg-orange-950/60 font-mono text-sm font-extrabold text-orange-300 shadow-[0_0_24px_rgba(255,140,30,0.65)]">
            П
          </div>
        </div>

        <div className="flex flex-col items-center gap-[2px]">
          <span className="text-[10px] font-bold uppercase tracking-[0.42em] text-orange-400/90">
            {label}
          </span>
          <h2 className="bg-gradient-to-r from-white via-orange-200 to-amber-500 bg-clip-text text-lg font-extrabold tracking-[0.22em] text-transparent">
            PROMETHEUS INFINITY
          </h2>
        </div>

        {/* Pure flexGrow Progress Bar (zero percentage widths) */}
        <div className="flex w-full flex-col gap-[2px]">
          <div className="flex h-[4px] w-full overflow-hidden rounded-full border border-orange-900/50 bg-[#140a05]">
            <div
              className="h-full bg-gradient-to-r from-orange-600 via-orange-400 to-amber-200 shadow-[0_0_12px_rgba(255,140,30,0.85)] transition-all duration-75"
              style={{ flexGrow: Math.max(1, progress) }}
            />
            <div style={{ flexGrow: Math.max(0, 100 - progress) }} />
          </div>
          <div className="flex items-center justify-between font-mono text-[9px] text-orange-300/75">
            <span className="flex items-center gap-1 truncate">
              <Radio className="h-2.5 w-2.5 shrink-0 text-orange-400 animate-pulse" />
              <span className="truncate">{BOOT_STAGES[stepIndex]}</span>
            </span>
            <span className="shrink-0 font-bold text-orange-200">{progress}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-950/25 px-3 py-1 font-mono text-[9px] text-emerald-300">
          <ShieldCheck className="h-3 w-3 text-emerald-400" />
          <span>ZERO-TRUST · WEBSOCKET SYNC</span>
        </div>
      </div>

      <style>{`
        @keyframes promSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes promSpinRev { from { transform: rotate(360deg); } to { transform: rotate(0deg); } }
      `}</style>
    </div>
  );
};
