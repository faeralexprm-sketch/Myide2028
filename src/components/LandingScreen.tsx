import React, { useState } from 'react';
import { Volume2, VolumeX, Compass, ChevronLeft } from 'lucide-react';
import { speakText } from '../services/apiClient';

interface LandingProps {
  onStart: () => void;
  onExplore3D?: () => void;
}

export const FireSparks: React.FC<{ count?: number }> = ({ count = 28 }) => {
  const sparks = React.useMemo(
    () =>
      Array.from({ length: count }).map((_, i) => ({
        id: i,
        size: 1.5 + (i % 3) * 0.9,
        leftVw: (i * 3.7 + (i % 7) * 2.1) % 98,
        duration: 4.1 + (i % 5) * 0.85,
        delay: (i % 6) * 0.95,
        drift: (i % 2 === 0 ? 1 : -1) * (14 + (i % 4) * 9),
        rise: 32 + (i % 5) * 6,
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
              'radial-gradient(circle, rgba(255,228,176,1) 0%, rgba(255,150,42,0.95) 45%, rgba(255,85,10,0.4) 100%)',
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
          14%  { opacity: 0.95; }
          70%  { opacity: 0.5; }
          100% { transform: translate3d(var(--drift), var(--rise), 0); opacity: 0; }
        }
      `}</style>
    </div>
  );
};

export const EmberBackdrop: React.FC = () => (
  <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#0a0604]">
    <div className="absolute left-[50vw] top-[34dvh] h-[60dvh] w-[60dvh] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,120,20,0.2),rgba(120,40,5,0.07),transparent)] blur-3xl" />
    <div className="absolute -bottom-[12dvh] left-[50vw] h-[40dvh] w-[115vw] -translate-x-1/2 rounded-[100%] bg-[radial-gradient(ellipse,rgba(255,90,10,0.14),transparent)] blur-3xl" />
    <div
      className="absolute inset-0 opacity-50"
      style={{
        backgroundImage:
          'radial-gradient(1px 1px at 20vw 30dvh, rgba(255,180,120,0.55), transparent),' +
          'radial-gradient(1px 1px at 70vw 60dvh, rgba(255,140,60,0.45), transparent),' +
          'radial-gradient(1.5px 1.5px at 40vw 80dvh, rgba(255,160,90,0.4), transparent),' +
          'radial-gradient(1px 1px at 85vw 20dvh, rgba(255,200,150,0.45), transparent),' +
          'radial-gradient(1px 1px at 10vw 70dvh, rgba(255,150,70,0.35), transparent),' +
          'radial-gradient(1px 1px at 56vw 16dvh, rgba(255,210,160,0.4), transparent)',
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
    <div
      data-testid="landing-screen"
      className="relative m-0 flex flex-1 flex-col overflow-hidden bg-[#0a0604] p-0 font-sans text-white"
      style={{ height: '100dvh' }}
    >
      <EmberBackdrop />
      <FireSparks count={30} />

      {/* Minimal Top Bar matching reference */}
      <div className="relative z-20 flex h-[clamp(44px,6.2dvh,56px)] shrink-0 items-center justify-between bg-[#141210]/90 px-3 backdrop-blur-md">
        <button
          onClick={onStart}
          aria-label="Перейти к Хосту"
          className="flex h-[32px] w-[32px] items-center justify-center rounded-lg text-white/85 transition hover:bg-white/10"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        {onExplore3D && (
          <button
            onClick={onExplore3D}
            className="flex items-center gap-1.5 rounded-full border border-orange-500/35 bg-orange-950/25 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-orange-200 transition hover:bg-orange-500/20"
          >
            <Compass className="h-3 w-3 text-orange-400" />
            <span>3D Мегаполис</span>
          </button>
        )}
      </div>

      {/* Central Immersive Stage */}
      <div className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-4 pb-[calc(2px+env(safe-area-inset-bottom))] text-center">
        <div className="mb-[clamp(18px,5dvh,42px)] h-[34px] w-[34px] shrink-0 rounded-full border border-white/15 shadow-[0_0_24px_rgba(255,140,30,0.22)]" />

        <h1 className="text-[clamp(2.3rem,10vmin,3.8rem)] font-extrabold leading-[0.95] tracking-[0.06em] text-white drop-shadow-[0_0_28px_rgba(255,255,255,0.12)]">
          PROMETHEUS
        </h1>
        <h2 className="mt-1 bg-gradient-to-r from-[#fdba74] via-[#ff8c1e] to-[#d97706] bg-clip-text text-[clamp(2rem,8.8vmin,3.1rem)] font-extrabold leading-none tracking-[0.08em] text-transparent">
          PROJECT
        </h2>

        <p className="mt-[clamp(10px,2.4dvh,18px)] text-[clamp(1rem,4.2vmin,1.5rem)] font-light tracking-[0.55em] text-[#9a4d18]/90">
          ORIGINS
        </p>

        <p className="mt-[clamp(28px,6.8dvh,64px)] text-[clamp(0.75rem,2.4vmin,0.9rem)] font-medium tracking-[0.68em] text-[#ffe0c8]/75">
          ЧЕЛОВЕЧЕСТВО
        </p>

        <div className="mt-[clamp(22px,4.8dvh,42px)] h-px w-[176px] shrink-0 bg-gradient-to-r from-transparent via-[#ff8c1e] to-transparent shadow-[0_0_18px_2px_rgba(255,120,20,0.75)]" />

        <div className="mt-[clamp(30px,6.8dvh,64px)] flex flex-col items-center gap-2">
          <button
            data-testid="landing-start-btn"
            onClick={onStart}
            className="w-[min(360px,90vw)] shrink-0 rounded-full border border-[#ff8c1e]/75 bg-[#2a1205]/70 px-8 py-[clamp(14px,2.2dvh,19px)] text-[13px] font-semibold tracking-[0.42em] text-[#ffe8d6] shadow-[0_0_40px_-6px_rgba(255,120,20,0.72),inset_0_1px_0_rgba(255,200,140,0.2)] transition hover:border-[#ffb366] hover:bg-[#3d1907]/85 active:brightness-125"
          >
            НАЧАТЬ
          </button>
          {onExplore3D && (
            <button
              onClick={onExplore3D}
              className="w-[min(300px,82vw)] shrink-0 rounded-full border border-orange-900/50 bg-black/45 px-6 py-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-orange-200/75 transition hover:border-orange-500/45 hover:text-orange-100"
            >
              3D ИНФИНИТИ-СИТИ
            </button>
          )}
        </div>
      </div>

      {/* Circular Sound Toggle */}
      <div className="absolute bottom-[calc(18px+env(safe-area-inset-bottom))] right-4 z-20 flex flex-col items-center gap-1">
        <button
          onClick={toggleSound}
          aria-label="Звук"
          className={`flex h-[52px] w-[52px] items-center justify-center rounded-full border transition active:brightness-125 ${
            soundOn
              ? 'border-[#ff8c1e] bg-[#3c1905]/80 text-[#ffd2a8] shadow-[0_0_25px_-6px_rgba(255,120,20,0.85)]'
              : 'border-orange-800/45 bg-[#1b0c05]/70 text-[#ffd2a8]/55 hover:border-orange-500/60'
          }`}
        >
          {soundOn ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
        </button>
        <span className="text-[9px] font-bold tracking-[0.3em] text-[#ffd2a8]/70">ЗВУК</span>
      </div>
    </div>
  );
};
