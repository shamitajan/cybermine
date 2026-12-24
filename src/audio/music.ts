/** Plays one piece at a time, round and round, and changes from one to the next without the two ever overlapping. */
import { compile, type Score } from './score.ts';
import { Band } from './synth.ts';
import { TRACKS, type TrackName } from './tracks.ts';

/** How far ahead notes are handed to the audio clock. Long enough to ride out a slow frame. */
const AHEAD = 0.4, EVERY = 90;
const FADE = 0.45, RISE = 0.35;

const scores = new Map<TrackName, Score>();
export function scoreOf(name: TrackName): Score {
  let s = scores.get(name);
  if (!s) scores.set(name, (s = compile(TRACKS[name])));
  return s;
}

interface Deck { name: TrackName; band: Band; /** When the piece's first beat was, or would have been. */ zero: number; next: number; round: number }

export class Music {
  private readonly ctx: AudioContext;
  private readonly out: AudioNode;
  private deck: Deck | null = null;
  /** When the last piece will have faded away. */
  private clearAt = 0;
  /** Where each piece was left, in seconds, for those worth picking up again. */
  private readonly left = new Map<TrackName, number>();
  /** When each piece that is fading will be gone. */
  private readonly fading = new Map<Band, number>();

  constructor(ctx: AudioContext, out: AudioNode) {
    this.ctx = ctx; this.out = out;
    setInterval(() => this.fill(), EVERY);
  }
  get playing(): TrackName | null { return this.deck?.name ?? null; }
  /** How many pieces are sounding at this moment. More than one would be a fault. */
  get sounding(): number { const now = this.ctx.currentTime; return [...this.fading.values()].filter((end) => now < end).length + (this.deck && now >= this.begins ? 1 : 0); }
  private begins = 0;

  /** Change to another piece, or to silence. `keep` remembers the place, to carry on from later. */
  change(name: TrackName | null, keep: boolean): void {
    if (name === this.playing) return;
    const now = this.ctx.currentTime;
    if (this.deck) this.drop(this.deck, now, keep);
    this.deck = null;
    if (!name) return;
    const score = scoreOf(name), spb = 60 / TRACKS[name].bpm, begins = this.begins = Math.max(now + 0.06, this.clearAt), from = this.left.get(name) ?? 0, band = new Band(this.ctx, this.out, spb);
    this.left.delete(name);
    band.out.gain.setValueAtTime(0, now);
    band.out.gain.setValueAtTime(0, begins);
    band.out.gain.linearRampToValueAtTime(TRACKS[name].gain, begins + RISE);
    const next = score.notes.findIndex((n) => n.at * spb >= from);
    this.deck = { name, band, zero: begins - from, next: next < 0 ? 0 : next, round: next < 0 ? 1 : 0 };
    this.fill();
  }
  private drop({ name, band, zero }: Deck, now: number, keep: boolean): void {
    if (keep) this.left.set(name, Math.max(0, now - zero) % scoreOf(name).seconds); else this.left.delete(name);
    // One that had not begun yet can go at once.
    if (now < this.begins) { band.out.disconnect(); return; }
    const g = band.out.gain;
    g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(0, now + FADE);
    this.clearAt = now + FADE;
    this.fading.set(band, this.clearAt);
    const gone = () => { if (this.ctx.currentTime < now + FADE) { setTimeout(gone, 60); return; } band.out.disconnect(); this.fading.delete(band); };
    setTimeout(gone, FADE * 1000);
  }
  private fill(): void {
    const d = this.deck, now = this.ctx.currentTime;
    if (!d || this.ctx.state !== 'running') return;
    const { notes, seconds } = scoreOf(d.name), spb = 60 / TRACKS[d.name].bpm;
    for (;;) {
      const n = notes[d.next]!, at = d.zero + d.round * seconds + n.at * spb;
      if (at > now + AHEAD) return;
      // After a long stall, skip what was missed rather than play it all at once.
      if (at > now - 0.05) d.band.play(n, Math.max(at, now), spb);
      if (++d.next === notes.length) { d.next = 0; d.round++; }
    }
  }
}
