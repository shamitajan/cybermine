/** The instruments. Everything heard in the game is made here, note by note, so there are no recordings to load or license. */
import type { Drum, Note, Tone } from './score.ts';

export const hertz = (pitch: number): number => 440 * 2 ** ((pitch - 69) / 12);

interface Voice {
  wave: OscillatorType;
  /** A second oscillator this many cents away, for width. */
  spread?: number;
  /** An overtone that strikes and fades: how many times the note, and how strongly. */
  strike?: [number, number];
  /** Seconds to arrive, to fall back, and to fade once let go. */
  attack: number; decay: number; release: number;
  /** How much is left while held. */
  sustain: number;
  /** Highest frequency let through. */
  cut: number;
  vol: number;
  /** How much goes to the echo and to the room. */
  echo: number; room: number;
  pan?: number;
}
const VOICES: Record<Tone, Voice> = {
  pad: { wave: 'sawtooth', spread: 9, attack: 0.7, decay: 1, sustain: 0.8, release: 1.1, cut: 1300, vol: 0.025, echo: 0, room: 0.5 },
  glass: { wave: 'sine', strike: [3, 0.9], attack: 0.004, decay: 0.9, sustain: 0, release: 0.3, cut: 6000, vol: 0.06, echo: 0.35, room: 0.5, pan: 0.25 },
  bass: { wave: 'triangle', attack: 0.008, decay: 0.5, sustain: 0.45, release: 0.08, cut: 1100, vol: 0.165, echo: 0, room: 0.04 },
  sub: { wave: 'triangle', attack: 0.04, decay: 1.4, sustain: 0.6, release: 0.35, cut: 700, vol: 0.14, echo: 0, room: 0.05 },
  pluck: { wave: 'triangle', strike: [2, 0.6], attack: 0.004, decay: 0.35, sustain: 0, release: 0.12, cut: 5000, vol: 0.09, echo: 0.2, room: 0.25, pan: -0.25 },
  keys: { wave: 'triangle', strike: [4, 0.45], attack: 0.005, decay: 1.3, sustain: 0.12, release: 0.4, cut: 5000, vol: 0.14, echo: 0.25, room: 0.35 },
  lead: { wave: 'square', spread: 6, attack: 0.018, decay: 0.25, sustain: 0.65, release: 0.14, cut: 3200, vol: 0.038, echo: 0.3, room: 0.25 },
  reed: { wave: 'triangle', spread: 5, attack: 0.04, decay: 0.3, sustain: 0.8, release: 0.18, cut: 4200, vol: 0.075, echo: 0.25, room: 0.35 },
  bell: { wave: 'sine', strike: [3.5, 1.6], attack: 0.003, decay: 1.8, sustain: 0.05, release: 0.8, cut: 7000, vol: 0.095, echo: 0.3, room: 0.5 },
  pulse: { wave: 'square', attack: 0.004, decay: 0.13, sustain: 0, release: 0.05, cut: 2800, vol: 0.045, echo: 0.25, room: 0.15, pan: 0.2 },
};
const DRUMS: Record<Drum, { from: number; to: number; len: number; vol: number; kind: 'tone' | 'band' | 'high'; room: number; pan?: number }> = {
  kick: { kind: 'tone', from: 120, to: 44, len: 0.2, vol: 0.24, room: 0 },
  snare: { kind: 'band', from: 1900, to: 1500, len: 0.14, vol: 0.13, room: 0.25 },
  rim: { kind: 'tone', from: 820, to: 560, len: 0.045, vol: 0.06, room: 0.25, pan: 0.15 },
  hat: { kind: 'high', from: 7500, to: 7500, len: 0.035, vol: 0.09, room: 0, pan: 0.3 },
  shaker: { kind: 'high', from: 5200, to: 5200, len: 0.06, vol: 0.075, room: 0.05, pan: -0.3 },
  tick: { kind: 'tone', from: 2100, to: 1800, len: 0.025, vol: 0.06, room: 0.2, pan: 0.3 },
  tock: { kind: 'tone', from: 1500, to: 1200, len: 0.035, vol: 0.07, room: 0.2, pan: -0.3 },
  ping: { kind: 'tone', from: 1320, to: 1318, len: 0.5, vol: 0.03, room: 0.6, pan: 0.45 },
};

const kept = new WeakMap<BaseAudioContext, { hiss: AudioBuffer; room: AudioBuffer }>();
/** A second of noise, and the sound of an empty room, made once. */
export function noises(ctx: BaseAudioContext): { hiss: AudioBuffer; room: AudioBuffer } {
  let n = kept.get(ctx);
  if (n) return n;
  const rate = ctx.sampleRate, hiss = ctx.createBuffer(1, rate, rate), room = ctx.createBuffer(2, Math.round(rate * 1.2), rate);
  const h = hiss.getChannelData(0);
  for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1;
  for (let c = 0; c < 2; c++) {
    const d = room.getChannelData(c);
    let soft = 0;
    // Later reflections are duller, as they are off real walls.
    for (let i = 0; i < d.length; i++) { const t = i / d.length; soft += (Math.random() * 2 - 1 - soft) * (0.6 - 0.45 * t); d[i] = soft * (1 - t) ** 3; }
  }
  kept.set(ctx, (n = { hiss, room }));
  return n;
}

/** A band ready to play one piece. Drop it, and everything it still had to play goes with it. */
export class Band {
  readonly out: GainNode;
  private readonly ctx: BaseAudioContext;
  private readonly echo: GainNode;
  private readonly room: GainNode;
  private readonly desks = new Map<string, AudioNode>();

  constructor(ctx: BaseAudioContext, to: AudioNode, secondsPerBeat: number) {
    this.ctx = ctx;
    this.out = ctx.createGain();
    this.out.connect(to);
    this.echo = ctx.createGain();
    const delay = ctx.createDelay(1.5), again = ctx.createGain(), dull = ctx.createBiquadFilter();
    delay.delayTime.value = Math.min(1.4, secondsPerBeat * 0.75); again.gain.value = 0.32; dull.type = 'lowpass'; dull.frequency.value = 2200;
    this.echo.connect(delay); delay.connect(dull); dull.connect(again); again.connect(delay); dull.connect(this.out);
    this.room = ctx.createGain();
    const hall = ctx.createConvolver();
    hall.buffer = noises(ctx).room;
    this.room.connect(hall); hall.connect(this.out);
  }
  /** One filter and one place in the room for each instrument, shared by all its notes. */
  private desk(name: string, cut: number, kind: BiquadFilterType, pan: number, echo: number, room: number): AudioNode {
    const had = this.desks.get(name);
    if (had) return had;
    const { ctx } = this, filter = ctx.createBiquadFilter(), place = ctx.createStereoPanner();
    filter.type = kind; filter.frequency.value = cut; place.pan.value = pan;
    filter.connect(place); place.connect(this.out);
    for (const [amount, bus] of [[echo, this.echo], [room, this.room]] as const) if (amount) { const send = ctx.createGain(); send.gain.value = amount; place.connect(send); send.connect(bus); }
    this.desks.set(name, filter);
    return filter;
  }
  /** Play one note. Times are on the audio clock, in seconds. */
  play(n: Note, at: number, secondsPerBeat: number): void {
    if ('drum' in n) this.hit(n.drum, at, n.vol); else this.note(n.tone, n.pitch, at, n.len * secondsPerBeat, n.vol);
  }
  private note(tone: Tone, pitch: number, at: number, len: number, loud: number): void {
    const { ctx } = this, v = VOICES[tone], f = hertz(pitch), env = ctx.createGain(), g = env.gain, top = v.vol * loud, held = Math.max(top * v.sustain, 0.0001);
    const full = at + v.attack, end = Math.max(at + len, full), stop = end + v.release;
    g.value = 0;
    g.setValueAtTime(0, at);
    g.linearRampToValueAtTime(top, full);
    // Falls towards the held level at its own pace, so letting go early never clicks.
    g.setTargetAtTime(held, full, v.decay / 3);
    g.setTargetAtTime(0, end, v.release / 5);
    env.connect(this.desk(tone, v.cut, 'lowpass', v.pan ?? 0, v.echo, v.room));
    for (const cents of v.spread ? [-v.spread, v.spread] : [0]) {
      const o = ctx.createOscillator();
      o.type = v.wave; o.frequency.value = f; o.detune.value = cents;
      if (v.strike) {
        const [ratio, depth] = v.strike, m = ctx.createOscillator(), d = ctx.createGain();
        m.frequency.value = f * ratio;
        d.gain.setValueAtTime(f * depth, at); d.gain.setTargetAtTime(0, at, 0.09);
        m.connect(d); d.connect(o.frequency); m.start(at); m.stop(Math.min(stop, at + 0.7));
      }
      o.connect(env); o.start(at); o.stop(stop);
    }
  }
  private hit(drum: Drum, at: number, loud: number): void {
    const { ctx } = this, d = DRUMS[drum], env = ctx.createGain();
    // A gain stands at 1 until told otherwise, so the first sample of a hit could slip out at full volume as a click.
    env.gain.value = 0;
    env.gain.setValueAtTime(d.vol * loud, at);
    env.gain.exponentialRampToValueAtTime(0.0001, at + d.len);
    env.connect(this.desk(drum, d.kind === 'high' ? d.from : d.kind === 'band' ? d.from : 9000, d.kind === 'high' ? 'highpass' : d.kind === 'band' ? 'bandpass' : 'lowpass', d.pan ?? 0, 0, d.room));
    if (d.kind === 'tone') {
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(d.from, at); o.frequency.exponentialRampToValueAtTime(d.to, at + d.len);
      o.connect(env); o.start(at); o.stop(at + d.len);
    } else {
      const s = ctx.createBufferSource();
      s.buffer = noises(ctx).hiss; s.connect(env); s.start(at, Math.random() * 0.8, d.len);
    }
  }
}
