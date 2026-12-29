import React, { useState } from 'react';
import { ChevronLeft, Volume2, VolumeX, Sparkles, Compass } from 'lucide-react';
import { speakText } from '../services/apiClient';

interface LandingProps {
  onStart: () => void;
  onExplore3D?: () => void;
}

export const FireSparks: React.FC<{ count?: number }> = ({ count = 26 }) => {
  const sparks = React.useMemo(
    () =>
      Array.from({ length: count }).map((_, i) => ({
        id: i,
        size: 1.5 + (i % 3) * 0.8,
        leftVw: (i * 3.8 + (i % 7) * 2.2) % 98,
        duration: 4.2 + (i % 5) * 0.9,
        delay: (i % 6) * 1.1,
        drift: ((i % 2 === 0 ? 1 : -1) * (15 + (i % 4) * 8)),
        rise: 40 + (i % 5) * 8,
      })),
    [count]
  );

  return (
    <div className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">
      {sparks.map((s) => (
        <span
          key={s.id}
          className="absolute rounded-full"
          style={{
            left: `${s.leftVw}vw`,
            bottom: '-8px',
            width: `${s.size}px`,
            height: `${s.size}px`,
            background:
              'radial-gradient(circle, rgba(255,230,180,1) 0%, rgba(255,145,40,0.95) 45%, rgba(255,80,10,0.4) 100%)',
            boxShadow: '0 0 6px 1px rgba(255,140,40,0.8)',
            ['--rise' as any]: `-${s.rise}dvh`,
            ['--drift' as any]: `${s.drift}px`,
            animation: `eternaSpark ${s.duration}s ease-out ${s.delay}s infinite`,
            opacity: 0,
            willChange: 'transform, opacity',
          }}
        />
      ))}
      <style>{`
        @keyframes eternaSpark {
          0%   { transform: translate3d(0, 0, 0); opacity: 0; }
          15%  { opacity: 0.95; }
          75%  { opacity: 0.45; }
          100% { transform: translate3d(var(--drift), var(--rise), 0); opacity: 0; }
        }
      `}</style>
    </div>
  );
};

export const EmberBackdrop: React.FC = () => (
  <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
    <div className="absolute left-[50vw] top-[30dvh] h-[55dvh] w-[55dvh] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,120,20,0.18),rgba(120,40,5,0.06),transparent)] blur-2xl" />
    <div className="absolute -bottom-[10dvh] left-[50vw] h-[35dvh] w-[110vw] -translate-x-1/2 rounded-[100%] bg-[radial-gradient(ellipse,rgba(255,90,10,0.12),transparent)] blur-3xl" />
    <div
      className="absolute inset-0 opacity-40"
      style={{
        backgroundImage:
          'radial-gradient(1px 1px at 20vw 30dvh, rgba(255,180,120,0.5), transparent),' +
          'radial-gradient(1px 1px at 70vw 60dvh, rgba(255,140,60,0.4), transparent),' +
          'radial-gradient(1.5px 1.5px at 40vw 80dvh, rgba(255,160,90,0.35), transparent),' +
          'radial-gradient(1px 1px at 85vw 20dvh, rgba(255,200,150,0.4), transparent),' +
          'radial-gradient(1px 1px at 10vw 70dvh, rgba(255,150,70,0.3), transparent)',
      }}
    />
    <div className="absolute inset-0 bg-black/40" />
  </div>
);

export const LandingScreen: React.FC<LandingProps> = ({ onStart, onExplore3D }) => {
  const [soundOn, setSoundOn] = useState(false);

  const toggleSound = () => {
    setSoundOn((prev) => {
      const next = !prev;
      if (next) {
        speakText('Система Прометей активирована. Добро пожаловать в Инфинити-Сити.');
      }
      return next;
    });
  };

  return (
    <div className="relative m-0 flex flex-1 flex-col overflow-hidden bg-[#0a0604] p-0 font-sans text-white" style={{ height: '100dvh' }}>
      <EmberBackdrop />
      <FireSparks count={28} />

      {/* Top Bar (0px edges) */}
      <div className="relative z-20 flex h-[clamp(40px,6dvh,52px)] shrink-0 items-center justify-between border-b border-orange-900/30 bg-[#120a06]/80 px-2 backdrop-blur-md">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-orange-400">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Prometheus Ecosystem · Phase II</span>
        </div>
        {onExplore3D && (
          <button
            onClick={onExplore3D}
            className="flex items-center gap-1 rounded-full border border-orange-500/40 bg-orange-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-orange-200 transition hover:bg-orange-500/20 active:brightness-125"
          >
            <Compass className="h-3 w-3" />
            <span>3D Мегаполис</span>
          </button>
        )}
      </div>

      {/* Central Content */}
      <div className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center gap-[clamp(8px,2dvh,20px)] overflow-y-auto px-3 pb-[calc(2px+env(safe-area-inset-bottom))] pt-0 text-center">
        <div className="h-[28px] w-[28px] shrink-0 rounded-full border border-white/20 shadow-[0_0_15px_rgba(255,140,30,0.6)]" />

        <div className="flex flex-col items-center gap-[2px]">
          <h1 className="text-[clamp(1.9rem,7.5vmin,3.2rem)] font-extrabold leading-[0.95] tracking-[0.06em] text-white">
            PROMETHEUS
          </h1>
          <h2 className="bg-gradient-to-r from-orange-300 via-orange-500 to-amber-600 bg-clip-text text-[clamp(1.6rem,6.5vmin,2.6rem)] font-extrabold leading-none tracking-[0.08em] text-transparent">
            PROJECT: INFINITY
          </h2>
          <p className="mt-1 text-[clamp(0.85rem,3.4vmin,1.25rem)] font-light tracking-[0.45em] text-orange-600/90">
            НАЦИЯ ИНФИНИТИ · ORIGINS
          </p>
        </div>

        <p className="mt-[clamp(6px,2dvh,20px)] text-[11px] font-medium tracking-[0.6em] text-orange-100/70">
          ЧЕЛОВЕЧЕСТВО & ИИ
        </p>

        <div className="h-px w-[160px] shrink-0 bg-gradient-to-r from-transparent via-orange-500 to-transparent shadow-[0_0_18px_2px_rgba(255,120,20,0.7)]" />

        <div className="flex flex-col items-center gap-2 pt-2">
          <button
            onClick={onStart}
            className="w-[min(320px,92vw)] shrink-0 rounded-full border border-orange-500/80 bg-gradient-to-r from-orange-500 via-orange-600 to-amber-600 px-6 py-[clamp(10px,1.8dvh,15px)] text-xs font-extrabold tracking-[0.35em] text-black shadow-[0_0_36px_-6px_rgba(255,120,20,0.85)] transition hover:brightness-110 active:brightness-125"
          >
            ВОЙТИ В ХОСТ
          </button>
          {onExplore3D && (
            <button
              onClick={onExplore3D}
              className="w-[min(320px,92vw)] shrink-0 rounded-full border border-orange-800/60 bg-black/40 px-6 py-[clamp(8px,1.5dvh,12px)] text-[11px] font-bold tracking-[0.25em] text-orange-200 transition hover:bg-orange-950/30"
            >
              ОБЗОР 3D ИНФИНИТИ-СИТИ
            </button>
          )}
        </div>
      </div>

      {/* Floating Sound Toggle */}
      <div className="absolute bottom-[calc(2px+env(safe-area-inset-bottom))] right-2 z-20 flex flex-col items-center gap-[2px]">
        <button
          onClick={toggleSound}
          aria-label="Звук"
          className={`flex h-[42px] w-[42px] items-center justify-center rounded-full border transition active:brightness-125 ${
            soundOn
              ? 'border-orange-500 bg-orange-950/70 text-orange-300 shadow-[0_0_20px_-4px_rgba(255,120,20,0.8)]'
              : 'border-orange-800/40 bg-black/50 text-orange-300/50'
          }`}
        >
          {soundOn ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
        </button>
        <span className="text-[8px] font-bold tracking-[0.25em] text-orange-200/70">ЗВУК</span>
      </div>
    </div>
  );
};
