/** Turns written music into a list of notes. Pure, so every tune can be checked without a speaker. */

export type Tone = 'pad' | 'glass' | 'bass' | 'sub' | 'pluck' | 'keys' | 'lead' | 'reed' | 'bell' | 'pulse';
export type Drum = 'kick' | 'snare' | 'rim' | 'hat' | 'shaker' | 'tick' | 'tock' | 'ping';

export interface Part {
  tone: Tone;
  /** Loudness beside the rest of the piece. 1 is ordinary. */
  vol?: number;
  /** A melody: names and lengths in eighths, such as "a4/2 r/2 c5/4". It must fill the section exactly. */
  tune?: string;
  /** A figure over each bar's chord, sixteen steps long: a digit is a note of the chord counting up, - holds it, . rests. */
  figure?: string;
  /** Hold the whole chord for the bar. */
  hold?: boolean;
  /** The middle of the range for figures and held chords, as a note name. */
  around?: string;
  /** Count chord notes from the root, as a bass does, rather than from the nearest. */
  rooted?: boolean;
}
export interface Section {
  /** One chord a bar, such as "Am F C G7". */
  chords: string;
  parts: Part[];
  /** Sixteen steps a bar, or a whole number of bars: x is a hit, o a soft one. */
  drums?: Partial<Record<Drum, string>>;
}
export interface Track { title: string; bpm: number; gain: number; sections: Section[] }

/** Times are in beats from the start of the piece. */
export type Note = { at: number; vol: number } & ({ tone: Tone; pitch: number; len: number } | { drum: Drum });
export interface Score { notes: Note[]; beats: number; seconds: number }

export const BEATS = 4, STEPS = 16;
const LETTERS: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const SHAPES: Record<string, number[]> = { '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus4: [0, 5, 7], add9: [0, 4, 7, 14], madd9: [0, 3, 7, 14] };

/** "f#5" as a number, with 60 for middle C (c4). */
export function pitch(name: string): number {
  const m = /^([a-g])([#b]?)(\d)$/.exec(name);
  if (!m) throw new Error(`Not a note: ${name}`);
  return 12 * (Number(m[3]) + 1) + LETTERS[m[1]!]! + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
/** The notes of a chord above its root, with the root in the octave that starts at middle C. */
export function chord(name: string): number[] {
  const m = /^([A-G])([#b]?)(.*)$/.exec(name), shape = m && SHAPES[m[3]!];
  if (!m || !shape) throw new Error(`Not a chord: ${name}`);
  const root = pitch(`${m[1]!.toLowerCase()}${m[2]}4`);
  return shape.map((n) => root + n);
}
/** The same notes, moved by octaves to sit round a middle note, lowest first. This keeps one chord near the next. */
export const near = (notes: number[], middle: number): number[] =>
  [...new Set(notes.map((n) => n + 12 * Math.round((middle - n) / 12)))].sort((a, b) => a - b);

export function tune(text: string): { pitch: number | null; len: number }[] {
  return text.trim().split(/\s+/).map((t) => {
    const [name, len] = t.split('/');
    if (!(Number(len) > 0)) throw new Error(`Not a length: ${t}`);
    return { pitch: name === 'r' ? null : pitch(name!), len: Number(len) / 2 };
  });
}

export function compile(track: Track): Score {
  const notes: Note[] = [];
  let start = 0;
  for (const s of track.sections) {
    const chords = s.chords.trim().split(/\s+/).map(chord), length = chords.length * BEATS;
    for (const p of s.parts) {
      const vol = p.vol ?? 1, middle = pitch(p.around ?? 'c4');
      if (p.tune) {
        let at = 0;
        for (const n of tune(p.tune)) { if (n.pitch !== null) notes.push({ at: start + at, len: n.len, pitch: n.pitch, tone: p.tone, vol }); at += n.len; }
        if (at !== length) throw new Error(`${track.title}: a tune of ${at} beats in a section of ${length}`);
      }
      chords.forEach((c, bar) => {
        const from = start + bar * BEATS, placed = near(c, middle), low = p.rooted ? c.map((n) => n + 12 * Math.round((middle - c[0]!) / 12)) : placed;
        if (p.hold) for (const n of placed) notes.push({ at: from, len: BEATS, pitch: n, tone: p.tone, vol });
        if (!p.figure) return;
        if (p.figure.length % STEPS) throw new Error(`${track.title}: a figure of ${p.figure.length} steps`);
        const bars = p.figure.length / STEPS, line = p.figure.slice((bar % bars) * STEPS, (bar % bars) * STEPS + STEPS);
        for (let i = 0; i < STEPS; i++) {
          const d = line[i]!;
          if (!/\d/.test(d)) continue;
          let end = i + 1;
          while (line[end] === '-') end++;
          const k = Number(d);
          notes.push({ at: from + i / 4, len: (end - i) / 4, pitch: low[k % low.length]! + 12 * Math.floor(k / low.length), tone: p.tone, vol });
        }
      });
    }
    for (const [drum, line] of Object.entries(s.drums ?? {}) as [Drum, string][]) {
      if (line.length % STEPS) throw new Error(`${track.title}: ${drum} has ${line.length} steps`);
      for (let i = 0; i < length * 4; i++) { const hit = line[i % line.length]; if (hit === 'x' || hit === 'o') notes.push({ at: start + i / 4, drum, vol: hit === 'x' ? 1 : 0.5 }); }
    }
    start += length;
  }
  notes.sort((a, b) => a.at - b.at);
  return { notes, beats: start, seconds: (start * 60) / track.bpm };
}
