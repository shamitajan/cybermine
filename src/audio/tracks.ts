/**
 * The music of CYBERMINE. Original compositions, written for this game. All rights reserved: see "Licence" in README.md.
 *
 * One idea runs through all of it, the five notes that climb and settle in the title's bell tune. The island plays it in
 * the major, each case bends it to its own key and temper, and the ending finally plays it out in full.
 */
import type { Section, Track } from './score.ts';

export type TrackName = 'title' | 'overworld' | 'inbox' | 'cipher' | 'web' | 'network' | 'evidence' | 'vault' | 'ending';

// --- Title: mist over the island, and a bell ---

const titleBed = (chords: string): Section => ({ chords, parts: [
  { tone: 'pad', hold: true, around: 'a3' },
  { tone: 'sub', figure: '0---------------', rooted: true, around: 'a2' },
  { tone: 'glass', figure: '0...2...1...3...', around: 'a4', vol: 0.8 },
] });
const title: Track = { title: 'Before the Bell', bpm: 74, gain: 1, sections: [
  titleBed('Am Fmaj7 Cmaj7 G'),
  { ...titleBed('Am Fmaj7 C G Am Fmaj7 Dm7 E'), parts: [...titleBed('Am').parts, { tone: 'bell', tune: `
    a4/2 c5/2 e5/4   d5/2 c5/2 a4/4   g4/2 c5/2 e5/4   d5/6 r/2
    a4/2 c5/2 e5/2 g5/2   f5/2 e5/2 c5/4   d5/2 f5/2 e5/2 d5/2   e5/4 b4/4` }] },
  { ...titleBed('Fmaj7 G Em7 Am Fmaj7 G Cadd9 Cadd9'), parts: [...titleBed('Am').parts, { tone: 'reed', vol: 0.8, tune: `
    a5/4 g5/2 f5/2   g5/4 d5/4   e5/2 g5/2 b5/4   a5/4 e5/4
    f5/2 a5/2 g5/2 f5/2   d5/4 g5/4   e5/8   r/8` }] },
  titleBed('Am Fmaj7 Dm7 E'),
] };

// --- Overworld: boots on a path ---

const strolling = { kick: 'x.......x.o.....', rim: '....x.......x...', shaker: 'o.x.o.x.o.x.o.x.' };
const walkBed = [
  { tone: 'bass', figure: '0---..0-2---0-..', rooted: true, around: 'c3' },
  { tone: 'pluck', figure: '0.2.1.2.3.2.1.2.', around: 'e4', vol: 0.7 },
  { tone: 'pad', hold: true, around: 'e4', vol: 0.55 },
] satisfies Section['parts'];
const homeTune = `
    c5/1 e5/1 g5/2 r/1 f5/1 e5/2   d5/3 b4/1 d5/4   c5/1 e5/1 a5/2 r/1 g5/1 e5/2   f5/3 e5/1 c5/4
    e5/2 g5/2 c6/3 b5/1   a5/2 g5/2 f5/2 a5/2   f5/2 e5/2 d5/3 e5/1   d5/6 r/2`;
const overworld: Track = { title: 'Eight Places to Walk', bpm: 104, gain: 1, sections: [
  { chords: 'C F C G', parts: walkBed, drums: { shaker: strolling.shaker } },
  { chords: 'C G Am F C F Dm G', parts: [...walkBed, { tone: 'lead', tune: homeTune }], drums: strolling },
  { chords: 'Am Em F C Dm Am F G', parts: [...walkBed, { tone: 'bell', vol: 0.9, tune: `
    e5/4 c5/2 d5/2   b4/6 r/2   a4/2 c5/2 f5/4   e5/6 r/2
    d5/2 f5/2 a5/4   g5/2 e5/2 c5/4   f5/2 e5/2 d5/2 c5/2   d5/4 g5/4` }], drums: { kick: strolling.kick, shaker: strolling.shaker } },
  { chords: 'F G Em Am F G C C', parts: [
    { tone: 'pad', hold: true, around: 'e4' }, { tone: 'sub', figure: '0-------2-------', rooted: true, around: 'c3' }, { tone: 'pluck', figure: '0...1...2...3...', around: 'g4', vol: 0.8 },
  ], drums: { shaker: '..o...o...o...o.' } },
  { chords: 'C G Am F C F Dm G', parts: [...walkBed, { tone: 'reed', tune: homeTune }], drums: strolling },
] };

// --- Case 01, The Inbox: tiptoeing among the letters ---

const sneak = [
  { tone: 'bass', figure: '0...2...0...1...', rooted: true, around: 'd3' },
  { tone: 'pluck', figure: '....0.1.....2.1.', around: 'a4', vol: 0.8 },
] satisfies Section['parts'];
const tiptoe = { tick: 'x...o...x...o...', shaker: '..o...o...o...o.' };
const sneakTune = `
    d5/1 r/1 f5/1 r/1 a5/2 g#5/2   a5/3 f5/1 d5/4   g4/1 r/1 bb4/1 r/1 d5/2 c#5/2   e5/3 c#5/1 a4/4
    d5/1 r/1 f5/1 r/1 a5/2 bb5/2   a5/2 f5/2 d5/4   bb4/2 d5/2 g5/2 f5/2   e5/4 c#5/2 r/2`;
const inbox: Track = { title: 'Four Hundred Letters', bpm: 92, gain: 1.2, sections: [
  { chords: 'Dm Dm Gm A7', parts: sneak, drums: { tick: tiptoe.tick } },
  { chords: 'Dm Dm Gm A7 Dm Bb Gm A7', parts: [...sneak, { tone: 'reed', tune: sneakTune }], drums: tiptoe },
  { chords: 'Bb F Gm Dm Eb Bb A7 A7', parts: [{ tone: 'pad', hold: true, around: 'd4', vol: 0.9 }, { tone: 'bass', figure: '0-------2-------', rooted: true, around: 'd3' }, { tone: 'bell', tune: `
    f5/6 d5/2   c5/6 r/2   d5/4 bb4/4   a4/6 r/2   g5/4 eb5/4   f5/4 d5/4   c#5/4 e5/4   a4/6 r/2` }], drums: { tick: 'x.......o.......' } },
  { chords: 'Dm Dm Gm A7 Dm Bb Gm A7', parts: [...sneak, { tone: 'keys', tune: sneakTune }], drums: tiptoe },
] };

// --- Case 02, The Hidden Message: a music box that moves along by a bar ---

const cogs = [
  { tone: 'glass', figure: '0.2.1.3.2.1.3.2.', around: 'b4', vol: 0.75 },
  { tone: 'sub', figure: '0-------2-------', rooted: true, around: 'e3' },
] satisfies Section['parts'];
const cipher: Track = { title: 'Every Letter Moved Along', bpm: 96, gain: 0.95, sections: [
  { chords: 'Em C G D', parts: cogs, drums: { tock: 'x.......x.......', tick: '....o.......o...' } },
  { chords: 'Em C G D Em C Am B7', parts: [...cogs, { tone: 'pad', hold: true, around: 'g3', vol: 0.8 }, { tone: 'bell', tune: `
    e5/2 g5/2 b5/4   a5/2 g5/2 e5/4   d5/2 g5/2 b5/4   a5/6 r/2
    b5/2 a5/2 g5/4   e5/2 g5/2 c6/4   b5/2 a5/2 e5/2 c5/2   d#5/4 f#5/4` }], drums: { tock: 'x.......x.......', tick: '....o.......o...' } },
  { chords: 'Am Em Am Em C D B7 B7', parts: [{ tone: 'pad', hold: true, around: 'g3' }, { tone: 'sub', figure: '0---------------', rooted: true, around: 'e3' }, { tone: 'keys', tune: `
    c5/4 e5/4   b4/8   a4/4 c5/4   b4/6 r/2   e5/4 g5/4   f#5/4 a5/4   b5/4 a5/2 f#5/2   d#5/6 r/2` }], drums: { tick: 'o.......o.......' } },
  // The box answers itself, two beats late.
  { chords: 'Em C G D Em C Am B7', parts: [...cogs, { tone: 'bell', vol: 0.9, tune: `
    e5/2 g5/2 b5/4   a5/2 g5/2 e5/4   d5/2 g5/2 b5/4   a5/6 r/2
    b5/2 a5/2 g5/4   e5/2 g5/2 c6/4   b5/2 a5/2 e5/2 c5/2   d#5/4 f#5/4` }, { tone: 'reed', vol: 0.55, tune: `
    r/4 g4/4   r/4 g4/4   r/4 b4/4   r/4 a4/4   r/4 b4/4   r/4 g4/4   r/4 c5/4   r/4 b4/4` }], drums: { tock: 'x.......x.......', tick: '..o...o...o...o.' } },
] };

// --- Case 03, The Web Trap: something pulling on a thread ---

const thread = [
  { tone: 'bass', figure: '0.0.0.0.0.0.0.1.', rooted: true, around: 'b2' },
  { tone: 'pulse', figure: '0..1..2..1..0.2.', around: 'f#4', vol: 0.7 },
] satisfies Section['parts'];
const taut = { kick: 'x.........x.....', snare: '........x.......', hat: 'o.x.o.x.o.x.o.xo' };
const web: Track = { title: 'Three Cut Threads', bpm: 112, gain: 1.12, sections: [
  { chords: 'Bm Bm G A', parts: thread, drums: { hat: '..o...o...o...o.' } },
  { chords: 'Bm Bm G A Bm Bm G F#7', parts: [...thread, { tone: 'lead', vol: 0.9, tune: `
    b4/1 r/1 d5/1 r/1 f#5/4   e5/3 d5/1 c#5/2 d5/2   b4/2 d5/2 g5/4   e5/6 r/2
    f#5/1 r/1 b5/1 r/1 a5/2 f#5/2   d5/3 e5/1 f#5/4   g5/2 f#5/2 d5/4   c#5/4 a#4/4` }], drums: taut },
  { chords: 'Em Bm Em F#7 G A Bm F#7', parts: [{ tone: 'bass', figure: '0---....0---..1.', rooted: true, around: 'b2' }, { tone: 'pad', hold: true, around: 'd4' }, { tone: 'keys', tune: `
    e5/4 g5/4   f#5/6 r/2   e5/2 g5/2 b5/4   a#5/4 f#5/4   g5/4 d5/4   a5/4 e5/4   f#5/4 d5/4   c#5/6 r/2` }], drums: { kick: 'x...............', hat: '..o...o...o...o.' } },
  { chords: 'Bm Bm G A Bm Bm G F#7', parts: [...thread, { tone: 'pad', hold: true, around: 'd4', vol: 0.7 }], drums: taut },
] };

// --- Case 04, The Network: machines at work, and one of them calling out ---

const hum = [
  { tone: 'bass', figure: '0.0-..0.0.0-..2.', rooted: true, around: 'a2' },
  { tone: 'pulse', figure: '0.1.2.3.2.1.2.3.', around: 'a4', vol: 0.6 },
] satisfies Section['parts'];
/** Once every other bar, exactly on time. The player is here to find it. */
const beacon = 'x...............................';
const network: Track = { title: 'Every Sixty Seconds', bpm: 108, gain: 1.12, sections: [
  { chords: 'Am7 Am7 D D', parts: hum, drums: { ping: beacon, hat: '..o...o...o...o.' } },
  { chords: 'Am7 Am7 D D Am7 C G D', parts: [...hum, { tone: 'lead', vol: 0.9, tune: `
    e5/3 d5/1 c5/2 d5/2   e5/2 a5/2 g5/4   f#5/3 e5/1 d5/4   a4/2 d5/2 f#5/4
    a5/3 g5/1 e5/4   g5/2 e5/2 c5/4   d5/2 g5/2 b5/4   a5/6 r/2` }], drums: { ping: beacon, kick: 'x.......x.......', rim: '....x.......x...', hat: 'o.x.o.x.o.x.o.x.' } },
  { chords: 'F G Am7 Am7 F G D D', parts: [{ tone: 'pad', hold: true, around: 'c4' }, { tone: 'sub', figure: '0-------0-------', rooted: true, around: 'a2' }, { tone: 'bell', tune: `
    c5/4 a4/4   d5/4 b4/4   e5/8   r/8   f5/4 a5/4   g5/4 b5/4   a5/4 f#5/4   d5/6 r/2` }], drums: { ping: beacon, tick: 'o.......o.......' } },
  { chords: 'Am7 Am7 D D Am7 C G D', parts: [...hum, { tone: 'pad', hold: true, around: 'c4', vol: 0.7 }], drums: { ping: beacon, kick: 'x.......x.......', hat: 'o.x.o.x.o.x.o.x.' } },
] };

// --- Case 05, The Evidence Room: a room full of clocks ---

const clocks = { tick: 'x.......x.......', tock: '....x.......x...' };
const archive = [
  { tone: 'pad', hold: true, around: 'g3', vol: 0.8 },
  { tone: 'pluck', figure: '0...1...2...1...', around: 'd4', vol: 0.8 },
  { tone: 'sub', figure: '0---------------', rooted: true, around: 'g2' },
] satisfies Section['parts'];
const evidence: Track = { title: 'The Tower Clock Is Right', bpm: 80, gain: 1, sections: [
  { chords: 'Gm Eb Cm D7', parts: archive, drums: clocks },
  { chords: 'Gm Eb Cm D7 Gm Bb Cm D7', parts: [...archive, { tone: 'keys', tune: `
    d5/3 c5/1 bb4/4   g4/2 bb4/2 eb5/4   d5/3 c5/1 g4/4   a4/2 c5/2 f#5/4
    g5/3 f5/1 d5/4   f5/2 d5/2 bb4/4   c5/2 eb5/2 g5/2 eb5/2   d5/4 f#4/2 r/2` }], drums: clocks },
  { chords: 'Eb F Gm Gm Eb F Bb D7', parts: [{ tone: 'pad', hold: true, around: 'bb3' }, { tone: 'sub', figure: '0-------2-------', rooted: true, around: 'g2' }, { tone: 'reed', vol: 0.9, tune: `
    g5/4 eb5/4   f5/4 c5/4   d5/8   r/8   bb4/4 eb5/4   a4/4 f5/4   d5/6 r/2   c5/4 a4/4` }], drums: clocks },
] };

// --- Case 06, The AI Vault: something very large, listening ---

const machine = [
  { tone: 'sub', figure: '0---0---0---0-1-', rooted: true, around: 'c3' },
  { tone: 'glass', figure: '0..2..1..3..2.1.', around: 'c5', vol: 0.65 },
  { tone: 'pad', hold: true, around: 'c4', vol: 0.9 },
] satisfies Section['parts'];
const vault: Track = { title: 'Only Something It Read', bpm: 100, gain: 1, sections: [
  { chords: 'Cm Ab Fm G', parts: machine, drums: { kick: 'x...............' } },
  { chords: 'Cm Ab Fm G Cm Eb Ab G7', parts: [...machine, { tone: 'lead', vol: 0.85, tune: `
    c5/2 eb5/2 g5/4   ab5/3 g5/1 eb5/4   f5/2 ab5/2 c6/4   b5/6 r/2
    c6/3 bb5/1 g5/4   bb5/3 g5/1 eb5/4   c5/2 eb5/2 ab5/2 g5/2   f5/2 d5/2 b4/4` }], drums: { kick: 'x.....x...x.....', snare: '........x.......', hat: 'o.o.x.o.o.o.x.oo' } },
  { chords: 'Ab Bb Cm Cm Fm Ab G7 G7', parts: [{ tone: 'pad', hold: true, around: 'c4' }, { tone: 'sub', figure: '0---------------', rooted: true, around: 'c3' }, { tone: 'bell', tune: `
    eb5/4 c5/4   d5/4 f5/4   g5/8   r/8   ab5/4 f5/4   eb5/4 c5/4   b4/4 d5/4   f5/4 g5/2 r/2` }], drums: { kick: 'x.........o.....', tick: '..o...o...o...o.' } },
  { chords: 'Cm Ab Fm G Cm Eb Ab G7', parts: [...machine, { tone: 'pulse', figure: '0.0.1.1.2.2.1.1.', around: 'g4', vol: 0.55 }], drums: { kick: 'x.....x...x.....', snare: '........x.......', hat: 'o.o.x.o.o.o.x.oo' } },
] };

// --- The ending: the same five notes, home at last ---

const glad = [
  { tone: 'pad', hold: true, around: 'e4', vol: 0.8 },
  { tone: 'bass', figure: '0-----0-2---0---', rooted: true, around: 'c3' },
  { tone: 'pluck', figure: '0.1.2.3.2.1.2.3.', around: 'g4', vol: 0.7 },
] satisfies Section['parts'];
const dance = { kick: 'x.......x.o.....', snare: '....o.......o...', shaker: 'o.x.o.x.o.x.o.x.' };
const ending: Track = { title: 'The Right Investigator', bpm: 92, gain: 1.1, sections: [
  { chords: 'C F C G', parts: [{ tone: 'pad', hold: true, around: 'e4' }, { tone: 'glass', figure: '0...1...2...3...', around: 'g4' }, { tone: 'sub', figure: '0---------------', rooted: true, around: 'c3' }] },
  { chords: 'C G Am F C F G C', parts: [...glad, { tone: 'bell', tune: `
    c5/2 e5/2 g5/4   f5/2 d5/2 g5/4   a5/3 g5/1 e5/4   f5/2 a5/2 c6/4
    c6/3 b5/1 g5/4   a5/2 g5/2 f5/2 a5/2   g5/2 b5/2 d6/4   c6/6 r/2` }], drums: { shaker: dance.shaker, kick: 'x.......x.......' } },
  { chords: 'F G Em Am F G C C', parts: [...glad, { tone: 'reed', tune: `
    a5/4 c6/4   b5/4 g5/4   g5/2 b5/2 e5/4   a5/6 r/2   f5/2 a5/2 c6/4   d6/4 b5/4   c6/8   r/8` }], drums: dance },
  { chords: 'C G Am F C F G C', parts: [...glad, { tone: 'lead', vol: 0.8, tune: `
    c5/2 e5/2 g5/4   f5/2 d5/2 g5/4   a5/3 g5/1 e5/4   f5/2 a5/2 c6/4
    c6/3 b5/1 g5/4   a5/2 g5/2 f5/2 a5/2   g5/2 b5/2 d6/4   c6/6 r/2` }], drums: dance },
] };

export const TRACKS: Record<TrackName, Track> = { title, overworld, inbox, cipher, web, network, evidence, vault, ending };
