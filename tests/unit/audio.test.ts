import assert from 'node:assert/strict';
import { test } from 'node:test';
import { duck, gainOf, keepsPlace, trackFor, windowSound } from '../../src/audio/cues.ts';
import { EFFECTS, lengthOf } from '../../src/audio/effects.ts';
import { chord, compile, near, pitch, type Track } from '../../src/audio/score.ts';
import { TRACKS } from '../../src/audio/tracks.ts';
import { ROOMS } from '../../src/content/rooms.ts';
import { DEFAULT_SOUND, parseSave } from '../../src/core/storage.ts';

type Scene = Parameters<typeof trackFor>[0];
const scene = (more: Partial<Scene> = {}): Scene => ({ mode: 'play', place: 'island', overlay: null, flags: new Set<string>(), closing: null, epilogue: false, muted: false, dialogue: null, ...more });
const result = { score: 1, max: 1, hints: 0, mistakes: 0 }, solved = new Set(['solved:vault']);

test('notes, chords and voicings are read correctly', () => {
  assert.equal(pitch('a4'), 69);
  assert.equal(pitch('c#5'), pitch('db5'));
  assert.deepEqual(chord('Am'), [69, 72, 76]);
  assert.deepEqual(near(chord('C'), 60), [55, 60, 64]);
  assert.throws(() => pitch('h4')); assert.throws(() => chord('Xm'));
});
test('a tune must fill its section, and every part repeats with the chords', () => {
  const t = (tune: string): Track => ({ title: 'test', bpm: 60, gain: 1, sections: [{ chords: 'C G', parts: [{ tone: 'bell', tune }, { tone: 'bass', figure: '0---..2.........', rooted: true, around: 'c3' }], drums: { kick: 'x.......o.......' } }] });
  assert.throws(() => compile(t('c4/8')));
  const s = compile(t('c4/8 r/4 g4/4'));
  assert.equal(s.seconds, 8);
  assert.deepEqual(s.notes.filter((n) => 'tone' in n && n.tone === 'bell').map((n) => [n.at, 'pitch' in n && n.pitch]), [[0, 60], [6, 67]]);
  assert.deepEqual(s.notes.filter((n) => 'tone' in n && n.tone === 'bass').map((n) => 'len' in n && [n.at, n.pitch, n.len]), [[0, 48, 1], [1.5, 55, 0.25], [4, 43, 1], [5.5, 50, 0.25]]);
  assert.equal(s.notes.filter((n) => 'drum' in n).length, 4);
});
test('there is a piece for every place, each long enough not to nag, and playable on small speakers', () => {
  assert.deepEqual(Object.keys(TRACKS).sort(), ['ending', 'overworld', 'title', ...ROOMS.map((r) => r.id as string)].sort());
  for (const [name, t] of Object.entries(TRACKS)) {
    const s = compile(t);
    assert.ok(s.seconds >= 55, `${name} comes round after ${s.seconds} seconds`);
    for (const n of s.notes) { assert.ok(n.at >= 0 && n.at < s.beats); if ('pitch' in n) assert.ok(n.pitch >= 36 && n.pitch <= 91, `${name} has a note at ${n.pitch}`); }
    // It never falls silent for more than a bar, so the join between the end and the start cannot be a gap.
    s.notes.reduce((was, n) => { assert.ok(n.at - was <= 4, `${name} stops at beat ${was}`); return n.at; }, s.notes.at(-1)!.at - s.beats);
  }
});
test('melodies rest on their chords', () => {
  for (const [name, t] of Object.entries(TRACKS)) {
    const bars = t.sections.flatMap((s) => s.chords.trim().split(/\s+/)), tunes = compile(t).notes.filter((n) => 'tone' in n && ['lead', 'reed', 'bell', 'keys'].includes(n.tone));
    const at = tunes.filter((n) => 'pitch' in n && chord(bars[Math.floor(n.at / 4)]!).some((c) => (c - n.pitch) % 12 === 0));
    assert.ok(at.length / tunes.length > 0.7, `${name}: ${at.length} of ${tunes.length}`);
  }
});

test('each place has its own music, and only one piece is ever wanted', () => {
  assert.equal(trackFor(scene({ mode: 'loading' })), null);
  assert.equal(trackFor(scene({ mode: 'title' })), 'title');
  assert.equal(trackFor(scene({ mode: 'intro' })), 'title');
  assert.equal(trackFor(scene()), 'overworld');
  for (const r of ROOMS) assert.equal(trackFor(scene({ place: r.id })), r.id);
});
test('the ending has its own piece, from the victory until the last page is closed', () => {
  assert.equal(trackFor(scene({ place: 'vault', flags: solved, closing: { id: 'vault', result } })), null);
  assert.equal(trackFor(scene({ mode: 'intro', flags: solved })), 'ending');
  assert.equal(trackFor(scene({ flags: solved, epilogue: true })), 'ending');
  assert.equal(trackFor(scene({ flags: solved })), 'overworld');
});
test('pausing and muting silence the music and keep its place, and the sound settings let it be heard', () => {
  assert.equal(trackFor(scene({ overlay: 'menu' })), null);
  assert.equal(trackFor(scene({ muted: true })), null);
  assert.equal(trackFor(scene({ overlay: 'sound', place: 'web' })), 'web');
  assert.ok(keepsPlace(scene({ place: 'web' }), scene({ place: 'web', overlay: 'menu' })));
  assert.ok(keepsPlace(scene(), scene({ place: 'web' })), 'the island carries on where it was after a case');
  assert.ok(!keepsPlace(scene({ place: 'web' }), scene()));
  assert.ok(!keepsPlace(scene(), scene({ mode: 'title' })));
});
test('music steps back for maps, talk and fanfares', () => {
  const plain = duck(scene());
  for (const s of [scene({ overlay: 'map' }), scene({ closing: { id: 'web', result } })]) assert.ok(duck(s) < plain);
});
test('windows sound the same however they are opened', () => {
  assert.equal(windowSound(scene(), scene({ overlay: 'menu' })), 'pause');
  assert.equal(windowSound(scene({ overlay: 'menu' }), scene()), 'resume');
  assert.equal(windowSound(scene(), scene({ overlay: 'map' })), 'unfold');
  assert.equal(windowSound(scene({ overlay: 'map' }), scene()), 'fold');
  assert.equal(windowSound(scene({ overlay: 'menu' }), scene({ mode: 'title' })), null);
  assert.equal(windowSound(scene(), scene({ place: 'web' })), null);
});
test('effects are short, quiet enough to stack, and all defined', () => {
  for (const [name, blips] of Object.entries(EFFECTS)) {
    assert.ok(blips.length > 0 && lengthOf(name as keyof typeof EFFECTS) <= 3, name);
    for (const b of blips) assert.ok(b.f > 0 && b.len > 0 && (b.vol ?? 0.1) <= 0.45 && (b.swell ?? 0) < b.len, name);
  }
});

test('volume settings are checked when loaded, and older saves get sensible ones', () => {
  assert.equal(gainOf(0), 0); assert.equal(gainOf(10), 1); assert.ok(gainOf(5) < 0.5);
  const load = (more: object) => parseSave(JSON.stringify({ version: 2, flags: ['arrived'], ...more }));
  assert.deepEqual(load({}).sound, DEFAULT_SOUND);
  assert.deepEqual(load({ sound: { master: 3, music: 0, effects: 10 } }).sound, { master: 3, music: 0, effects: 10 });
  assert.deepEqual(load({ sound: { master: 99, music: -4, effects: 'loud' } }).sound, { master: 10, music: 0, effects: DEFAULT_SOUND.effects });
  assert.deepEqual(load({ sound: 'off', muted: true }).sound, DEFAULT_SOUND);
  assert.equal(load({ muted: true }).muted, true, 'a player who had turned sound off keeps it off');
});
