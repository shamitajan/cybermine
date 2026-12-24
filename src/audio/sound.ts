/** Tiny synthesised sound effects. Everything is generated, so there are no audio files to license. */
import { on, type SoundName } from '../core/events.ts';
import { getState } from '../core/store.ts';

let ctx: AudioContext | null = null;
interface Note { f: number; to?: number; at?: number; len: number; type?: OscillatorType; vol?: number }
const SOUNDS: Record<SoundName, Note[]> = {
  step: [{ f: 150, to: 80, len: 0.04, type: 'triangle', vol: 0.05 }],
  blip: [{ f: 520, len: 0.025, type: 'square', vol: 0.018 }],
  select: [{ f: 520, len: 0.05, type: 'square', vol: 0.04 }, { f: 780, at: 0.05, len: 0.07, type: 'square', vol: 0.04 }],
  open: [{ f: 392, len: 0.08, type: 'triangle', vol: 0.12 }, { f: 587, at: 0.07, len: 0.12, type: 'triangle', vol: 0.12 }],
  locked: [{ f: 190, to: 120, len: 0.1, type: 'square', vol: 0.06 }, { f: 150, to: 90, at: 0.12, len: 0.14, type: 'square', vol: 0.06 }],
  discover: [{ f: 523, len: 0.1, type: 'triangle', vol: 0.1 }, { f: 659, at: 0.09, len: 0.1, type: 'triangle', vol: 0.1 }, { f: 988, at: 0.18, len: 0.25, type: 'triangle', vol: 0.1 }],
  breach: [{ f: 220, to: 55, len: 0.9, type: 'sawtooth', vol: 0.09 }, { f: 233, to: 50, len: 0.9, type: 'square', vol: 0.05 }],
  stamp: [{ f: 180, to: 60, len: 0.09, type: 'square', vol: 0.12 }, { f: 660, at: 0.08, len: 0.1, type: 'triangle', vol: 0.08 }],
  wrong: [{ f: 233, len: 0.12, type: 'triangle', vol: 0.12 }, { f: 175, at: 0.11, len: 0.2, type: 'triangle', vol: 0.12 }],
  solve: [523, 659, 784, 1047, 1319].map((f, i) => ({ f, at: i * 0.1, len: i === 4 ? 0.5 : 0.14, type: 'triangle' as const, vol: 0.11 })),
  slam: [{ f: 110, to: 38, len: 0.22, type: 'square', vol: 0.12 }],
};

function play(name: SoundName): void {
  if (getState().muted || !ctx || ctx.state !== 'running') return;
  for (const n of SOUNDS[name]) {
    const t = ctx.currentTime + (n.at ?? 0), osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = n.type ?? 'sine';
    osc.frequency.setValueAtTime(n.f, t);
    if (n.to) osc.frequency.exponentialRampToValueAtTime(n.to, t + n.len);
    gain.gain.setValueAtTime(n.vol ?? 0.1, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + n.len);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t); osc.stop(t + n.len);
  }
}
export function startAudio(): void {
  // Browsers only allow sound after the player has interacted with the page. With a mouse that means the press; with a finger it means the lift.
  const unlock = () => {
    ctx ??= new AudioContext();
    // With no speakers this waits for ever, and Firefox calls that an error when the page closes. Silence is not a fault.
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('pointerup', unlock);
  window.addEventListener('touchend', unlock);
  window.addEventListener('keydown', unlock);
  on('sound', play);
}
