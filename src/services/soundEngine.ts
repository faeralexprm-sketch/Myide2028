/**
 * Procedural Web Audio API sound engine for Prometheus Project: Infinity.
 * Zero external audio dependencies. Unlocks lazily on first user gesture.
 */

import type { BeingMode } from '../types/infinity';

const STORAGE_KEY = 'prometheus_sound_enabled';

type Listener = (enabled: boolean) => void;

class PrometheusSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private enabled: boolean;
  private listeners = new Set<Listener>();
  private lastHoverAt = 0;

  constructor() {
    this.enabled = this.readInitialPreference();
  }

  private readInitialPreference(): boolean {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored === '0' || stored === 'false') return false;
      return true;
    } catch {
      return true;
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
    } catch {
      // ignore storage quota / private mode
    }
    this.listeners.forEach((fn) => fn(next));
    if (next) {
      this.ensureContext();
      this.playToggle(true);
    }
  }

  public toggle(): boolean {
    const next = !this.enabled;
    this.setEnabled(next);
    return next;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.22;
        this.masterGain.connect(this.ctx.destination);
      } catch {
        return null;
      }
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    delaySec = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart), now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.012, durationSec * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  /** Crisp cyber-glass button click */
  public playClick(): void {
    this.tone(720, 420, 0.055, 'triangle', 0.22);
    this.tone(1440, 980, 0.035, 'sine', 0.08, 0.006);
  }

  /** Ultra-soft hover tick (rate-limited) */
  public playHover(): void {
    const now = performance.now();
    if (now - this.lastHoverAt < 75) return;
    this.lastHoverAt = now;
    this.tone(920, 1180, 0.028, 'sine', 0.045);
  }

  /** Switch / toggle cue */
  public playToggle(on: boolean): void {
    if (on) {
      this.tone(420, 760, 0.075, 'triangle', 0.18);
      this.tone(840, 1120, 0.09, 'sine', 0.12, 0.04);
    } else {
      this.tone(680, 320, 0.08, 'triangle', 0.16);
    }
  }

  /** 3D orbital node lock-on chime */
  public playNodeSelect(computeLoad = 90): void {
    const base = 360 + Math.min(100, Math.max(0, computeLoad)) * 3.4;
    this.tone(base, base * 1.25, 0.09, 'sine', 0.2);
    this.tone(base * 1.5, base * 2, 0.14, 'triangle', 0.11, 0.04);
  }

  /** Distinct harmonic chord for MK-1 / MK-2 / MK-3 being modes */
  public playModeSwitch(mode: BeingMode): void {
    if (mode === 'MK-1') {
      // Calm emerald biological triad
      this.tone(330, 330, 0.18, 'sine', 0.18, 0);
      this.tone(440, 440, 0.2, 'sine', 0.14, 0.045);
      this.tone(554.37, 554.37, 0.24, 'triangle', 0.1, 0.09);
    } else if (mode === 'MK-2') {
      // Balanced amber cybernetic chord
      this.tone(392, 440, 0.14, 'triangle', 0.18, 0);
      this.tone(587.33, 659.25, 0.18, 'sine', 0.14, 0.05);
      this.tone(880, 880, 0.22, 'sine', 0.09, 0.09);
    } else {
      // Sharp crimson digital twin resonance
      this.tone(246.94, 493.88, 0.16, 'sawtooth', 0.075, 0);
      this.tone(369.99, 739.99, 0.18, 'triangle', 0.12, 0.04);
      this.tone(987.77, 1174.66, 0.2, 'sine', 0.11, 0.08);
    }
  }

  /** Positive confirmation / save / patch applied */
  public playSuccess(): void {
    this.tone(523.25, 523.25, 0.09, 'triangle', 0.16, 0);
    this.tone(659.25, 659.25, 0.11, 'sine', 0.15, 0.055);
    this.tone(1046.5, 1046.5, 0.2, 'sine', 0.12, 0.11);
  }

  /** Security warning / error / lockout override */
  public playAlert(): void {
    this.tone(310, 210, 0.14, 'sawtooth', 0.09, 0);
    this.tone(260, 175, 0.18, 'square', 0.06, 0.11);
  }

  /** Ambient vertical beacon sweep */
  public playPulse(): void {
    this.tone(180, 520, 0.24, 'sine', 0.11);
    this.tone(520, 260, 0.28, 'triangle', 0.07, 0.1);
  }
}

export const soundEngine = new PrometheusSoundEngine();
