/** The sound effects of CYBERMINE. Original designs, made for this game. All rights reserved: see "Licence" in README.md. */
import type { SoundName } from '../core/events.ts';

export interface Blip {
  /** Pitch in hertz, sliding to `to`. For noise, the middle of what is let through. */
  f: number; to?: number;
  at?: number; len: number; type?: OscillatorType | 'noise'; vol?: number;
  /** Seconds to swell. Without it a sound strikes. */
  swell?: number;
}
const run = (notes: number[], gap: number, len: number, vol: number, last = len, type: OscillatorType = 'triangle'): Blip[] =>
  notes.map((f, i) => ({ f, at: i * gap, len: i === notes.length - 1 ? last : len, type, vol }));

export const EFFECTS: Record<SoundName, Blip[]> = {
  // Moving about
  step: [{ f: 1100, to: 600, len: 0.06, type: 'noise', vol: 0.3 }, { f: 170, to: 90, len: 0.05, type: 'triangle', vol: 0.12 }],
  run: [{ f: 1500, to: 700, len: 0.055, type: 'noise', vol: 0.4 }, { f: 200, to: 100, len: 0.05, type: 'triangle', vol: 0.16 }],
  floor: [{ f: 230, to: 120, len: 0.045, type: 'triangle', vol: 0.18 }, { f: 2200, to: 1400, len: 0.025, type: 'noise', vol: 0.15 }],
  talk: [{ f: 440, len: 0.07, type: 'triangle', vol: 0.11 }, { f: 587, at: 0.07, len: 0.11, type: 'triangle', vol: 0.11 }],
  purr: [0, 0.09, 0.18, 0.27, 0.36].map((at) => ({ f: 92, to: 70, at, len: 0.075, type: 'sawtooth' as const, vol: 0.13 })),
  voice: [{ f: 520, len: 0.04, type: 'triangle', vol: 0.08 }],
  inspect: [{ f: 659, len: 0.06, type: 'triangle', vol: 0.1 }, { f: 880, at: 0.06, len: 0.1, type: 'triangle', vol: 0.08 }],
  // Doors
  knock: [{ f: 260, to: 150, len: 0.06, type: 'triangle', vol: 0.2 }, { f: 240, to: 140, at: 0.13, len: 0.07, type: 'triangle', vol: 0.2 }],
  door: [{ f: 170, to: 260, len: 0.2, type: 'sawtooth', vol: 0.035, swell: 0.08 }, { f: 500, to: 1100, len: 0.24, type: 'noise', vol: 0.09, swell: 0.1 }, { f: 120, to: 55, at: 0.24, len: 0.14, type: 'triangle', vol: 0.24 }],
  locked: [{ f: 190, to: 120, len: 0.1, type: 'square', vol: 0.06 }, { f: 150, to: 90, at: 0.12, len: 0.14, type: 'square', vol: 0.06 }],
  // Windows and buttons
  move: [{ f: 620, len: 0.04, type: 'triangle', vol: 0.11 }],
  press: [{ f: 520, len: 0.04, type: 'triangle', vol: 0.1 }, { f: 780, at: 0.035, len: 0.05, type: 'triangle', vol: 0.08 }],
  blip: [{ f: 700, len: 0.045, type: 'triangle', vol: 0.12 }],
  select: [{ f: 520, len: 0.05, type: 'square', vol: 0.055 }, { f: 780, at: 0.05, len: 0.07, type: 'square', vol: 0.055 }],
  open: [{ f: 392, len: 0.08, type: 'triangle', vol: 0.12 }, { f: 587, at: 0.07, len: 0.12, type: 'triangle', vol: 0.12 }],
  page: [{ f: 2600, to: 1200, len: 0.15, type: 'noise', vol: 0.24, swell: 0.03 }],
  unfold: [{ f: 1500, to: 3200, len: 0.09, type: 'noise', vol: 0.22, swell: 0.02 }, { f: 1800, to: 3600, at: 0.1, len: 0.11, type: 'noise', vol: 0.22, swell: 0.02 }, { f: 523, at: 0.16, len: 0.1, type: 'triangle', vol: 0.07 }],
  fold: [{ f: 3200, to: 1500, len: 0.09, type: 'noise', vol: 0.22, swell: 0.02 }, { f: 2400, to: 900, at: 0.09, len: 0.1, type: 'noise', vol: 0.22, swell: 0.02 }],
  pin: [{ f: 1100, to: 300, len: 0.06, type: 'triangle', vol: 0.14 }, { f: 784, at: 0.07, len: 0.16, type: 'triangle', vol: 0.09 }],
  pause: run([659, 494, 392], 0.07, 0.08, 0.1, 0.16),
  resume: run([392, 494, 659], 0.07, 0.08, 0.1, 0.16),
  // Working a case
  evidence: [{ f: 2000, to: 1200, len: 0.05, type: 'noise', vol: 0.12 }, ...run([587, 880, 1175], 0.07, 0.1, 0.1, 0.24)],
  stamp: [{ f: 180, to: 60, len: 0.1, type: 'square', vol: 0.1 }, { f: 1200, to: 400, len: 0.05, type: 'noise', vol: 0.2 }, { f: 880, at: 0.09, len: 0.16, type: 'triangle', vol: 0.09 }],
  correct: run([523, 659, 988], 0.08, 0.1, 0.11, 0.3),
  wrong: [{ f: 233, len: 0.13, type: 'triangle', vol: 0.15 }, { f: 175, at: 0.12, len: 0.24, type: 'triangle', vol: 0.15 }, { f: 185, at: 0.12, len: 0.24, type: 'triangle', vol: 0.05 }],
  refuse: [{ f: 262, len: 0.07, type: 'triangle', vol: 0.12 }, { f: 247, at: 0.09, len: 0.1, type: 'triangle', vol: 0.12 }],
  hint: [{ f: 880, len: 0.12, type: 'sine', vol: 0.09 }, { f: 1319, at: 0.09, len: 0.12, type: 'sine', vol: 0.08 }, { f: 1175, at: 0.18, len: 0.32, type: 'sine', vol: 0.08 }],
  // Milestones
  achievement: [...run([784, 988, 1175, 1568], 0.07, 0.1, 0.085, 0.4), { f: 2349, at: 0.28, len: 0.35, type: 'sine', vol: 0.03 }],
  unlock: [{ f: 1600, to: 900, len: 0.04, type: 'noise', vol: 0.2 }, { f: 300, to: 180, at: 0.06, len: 0.07, type: 'square', vol: 0.06 }, ...run([523, 784, 1047], 0.08, 0.1, 0.1, 0.35).map((b) => ({ ...b, at: b.at! + 0.15 }))],
  solve: [...run([523, 659, 784, 1047, 1319], 0.1, 0.14, 0.12, 0.6), { f: 523, at: 0.4, len: 0.6, type: 'triangle', vol: 0.07 }, { f: 784, at: 0.4, len: 0.6, type: 'triangle', vol: 0.06 }],
  triumph: [
    ...run([523, 659, 784, 1047], 0.13, 0.16, 0.1, 0.3), ...run([698, 880, 1047, 1397], 0.13, 0.16, 0.12, 0.3).map((b) => ({ ...b, at: b.at! + 0.62 })),
    ...[523, 659, 784, 1047, 1568].map((f) => ({ f, at: 1.28, len: 1.6, type: 'triangle' as const, vol: 0.05 })), { f: 131, at: 1.28, len: 1.4, type: 'triangle', vol: 0.18 },
  ],
  // The story's own moments
  breach: [{ f: 220, to: 55, len: 0.9, type: 'sawtooth', vol: 0.08 }, { f: 233, to: 50, len: 0.9, type: 'square', vol: 0.04 }, { f: 3000, to: 300, len: 0.7, type: 'noise', vol: 0.08 }],
  slam: [{ f: 110, to: 38, len: 0.24, type: 'square', vol: 0.12 }, { f: 700, to: 200, len: 0.12, type: 'noise', vol: 0.25 }],
  release: [{ f: 1800, to: 900, len: 0.04, type: 'noise', vol: 0.2 }, { f: 330, to: 660, len: 0.12, type: 'triangle', vol: 0.12 }, { f: 988, at: 0.12, len: 0.3, type: 'triangle', vol: 0.08 }],
  heart: [{ f: 262, len: 1.1, type: 'sine', vol: 0.12, swell: 0.12 }, { f: 784, len: 1.1, type: 'sine', vol: 0.06, swell: 0.12 }, { f: 1568, at: 0.1, len: 0.9, type: 'sine', vol: 0.03, swell: 0.1 }],
  cheer: [...run([523, 659, 784, 1047, 1319, 1568], 0.09, 0.13, 0.11, 0.7), { f: 2500, to: 4000, at: 0.3, len: 0.9, type: 'noise', vol: 0.06, swell: 0.3 }],
};

/** How high each person speaks, beside the voice above. Anyone not listed speaks at 1. */
export const PITCH: Record<string, number> = { chief: 0.72, pip: 1.3, quill: 0.62, silka: 1.12, patch: 0.95, wren: 0.86, bolt: 0.5, juno: 1.05, fen: 0.8, dot: 1.55, byte: 1.7, lode: 0.45, lodesick: 0.38, cavein: 0.33, note: 0.9 };
/** Tunes that announce something. Two at once would be a muddle. */
export const FANFARES: ReadonlySet<SoundName> = new Set<SoundName>(['solve', 'triumph', 'cheer']);
export const LESSER: ReadonlySet<SoundName> = new Set<SoundName>(['correct', 'stamp', 'achievement', 'unlock', 'evidence']);

export const lengthOf = (name: SoundName): number => Math.max(...EFFECTS[name].map((b) => (b.at ?? 0) + b.len));
/** Schedule an effect. Works the same on a live or an offline audio clock. */
export function playEffect(ctx: BaseAudioContext, to: AudioNode, hiss: AudioBuffer, name: SoundName, at: number, pitch = 1): void {
  for (const b of EFFECTS[name]) {
    const t = at + (b.at ?? 0), end = t + b.len, gain = ctx.createGain(), top = b.vol ?? 0.1;
    gain.gain.value = 0;
    if (b.swell) { gain.gain.setValueAtTime(0.0001, t); gain.gain.linearRampToValueAtTime(top, t + b.swell); } else gain.gain.setValueAtTime(top, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    gain.connect(to);
    if (b.type === 'noise') {
      const s = ctx.createBufferSource(), band = ctx.createBiquadFilter();
      s.buffer = hiss; band.type = 'bandpass'; band.Q.value = 0.8;
      band.frequency.setValueAtTime(b.f, t); band.frequency.exponentialRampToValueAtTime(b.to ?? b.f, end);
      s.connect(band); band.connect(gain); s.start(t, Math.random() * 0.4, b.len);
    } else {
      const o = ctx.createOscillator();
      o.type = b.type ?? 'sine';
      o.frequency.setValueAtTime(b.f * pitch, t);
      if (b.to) o.frequency.exponentialRampToValueAtTime(b.to * pitch, end);
      o.connect(gain); o.start(t); o.stop(end);
    }
  }
}
