import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { COST, MAX, align, blank, hintFor, matched, origin, pin, restore, result, set, study, swap, takeHint, tell, tie, told, type EvidenceState } from '../../src/challenges/evidence/case.ts';
import { CARDS, DEEDS, HONEST, PROGRAMS, STORY, TAPES, TOWER, cardById, clock, programById, tapeById } from '../../src/challenges/evidence/night.ts';

const read = (): EvidenceState => study(study(blank(), 'notebook'), 'page');
const clocks = (s = read()): EvidenceState => [['door', 'slack', 'dip'], ['catalogue', 'dark', 'dip'], ['urn', 'woke', 'dip']].reduce((n, [t, e, m]) => align(n, t!, e!, m!).state, s);
const tied = (): EvidenceState => DEEDS.reduce((n, d) => tie(n, d.id, d.pid).state, clocks());
const laid = (ids: string[]): EvidenceState => ids.reduce(pin, tied());
const minutes = (t: string) => { const [h, m] = t.split(':').map(Number); return h! * 60 + m!; };

test('each clock can only be set by a moment both records truly felt', () => {
  const fits = TAPES.map((t) => [t.id, t.entries.flatMap((e) => TOWER.filter((m) => align(blank(), t.id, e.id, m.id).ok).map((m) => `${e.id}=${m.id}`))]);
  assert.deepEqual(fits, [['door', ['shook=bell', 'slack=dip', 'sealed=stop']], ['catalogue', ['dark=dip']], ['urn', ['woke=dip']]]);
});
test('once corrected, every record agrees with the earlier cases', () => {
  const when = (t: string, e: string) => { const x = tapeById(t); return clock(x.entries.find((n) => n.id === e)!.at + x.shift); };
  assert.deepEqual([when('door', 'shook'), when('door', 'slack'), when('door', 'sealed'), when('door', 'cart')], ['02:30', '02:46', '02:47', '03:11']);
  assert.deepEqual([when('catalogue', 'lamp'), when('catalogue', 'page'), when('catalogue', 'wound')], ['02:38', '03:08', '03:20']);
  assert.deepEqual([when('urn', 'guest'), when('urn', 'call'), when('urn', 'tea')], ['02:49', '02:51', '03:05']);
});
test('the story is in true order, though its stamps are not', () => {
  const names: Record<string, string> = { 'Archive door': 'door', Catalogue: 'catalogue', 'Tea urn memory': 'urn' };
  const written = STORY.map((id) => minutes(cardById(id).stamp.replace('+', '')));
  const real = STORY.map((id, i) => { const c = cardById(id), t = names[c.source]; assert.ok(t || HONEST.includes(c.source), c.source); return written[i]! + (t ? tapeById(t).shift : 0); });
  assert.deepEqual(real, [...real].sort((a, b) => a - b));
  assert.equal(new Set(real).size, STORY.length);
  assert.notDeepEqual(written, [...written].sort((a, b) => a - b));
  assert.equal(STORY.length, 8);
  assert.equal(CARDS.length, 11);
});
test('every deed was done by a program that had started, in the right family', () => {
  const root = (pid: number): boolean => { const p = programById(pid); return p.pid === 19 || (p.parent !== null && root(p.parent)); };
  for (const p of PROGRAMS) { assert.equal(!!p.bad, root(p.pid), p.name); if (p.parent !== null) assert.ok(programById(p.parent).at <= p.at); }
  for (const d of DEEDS) assert.ok(minutes(d.text.match(/\d\d:\d\d/)![0]) >= programById(d.pid).at + tapeById('urn').shift, d.id);
  for (const d of DEEDS) for (const p of PROGRAMS) if (p.pid !== d.pid) { const o = tie(clocks(), d.id, p.pid); assert.equal(o.points, -COST.wrong); assert.equal(tie(o.state, d.id, p.pid).points, 0); }
  assert.match(tie(clocks(), 'filed', 30).text, /wrong family/);
});
test('the whole case can be solved for every point', () => {
  const s = tell(laid(STORY)); assert.equal(s.points, 60);
  const end = origin(s.state, 'letter'); assert.ok(end.state.done);
  assert.deepEqual(result(end.state), { score: MAX, max: MAX, hints: 0, mistakes: 0 }); assert.equal(MAX, 200);
});
test('nothing can be skipped', () => {
  assert.deepEqual(tie(read(), 'beat', 22).state, read());
  assert.equal(tell({ ...clocks(), board: STORY }).points, 0);
  assert.equal(tell(laid(STORY.slice(0, 7))).points, 0);
  assert.deepEqual(origin(tied(), 'letter').state, tied());
  assert.equal(align(clocks(), 'door', 'slack', 'dip').points, 0);
  assert.ok(set(clocks()) && !matched(clocks()) && matched(tied()) && !told(tied()));
});
test('a broken story keeps what is proven and says where it breaks', () => {
  const o = tell(laid(['bell', 'letter', 'gate', 'silka', 'urn', 'beat', 'page', 'cart']));
  assert.equal(o.points, -COST.wrong); assert.equal(o.state.held, 3); assert.match(o.text, /first 3 cards hold/);
  assert.equal(tell(o.state).points, 0, 'the same mistake costs once');
  assert.deepEqual(pin(o.state, 'letter'), o.state, 'proven cards stay up'); assert.deepEqual(swap(o.state, 2), o.state);
  assert.ok(tell(swap(o.state, 3)).ok);
  for (const c of CARDS.filter((x) => x.place === null)) { const t = tell(laid(['bell', c.id, ...STORY.slice(1, 7)])); assert.ok(t.text.includes(c.why)); }
});
test('the first event is not the way in, and every wrong answer says why', () => {
  const s = tell(laid(STORY)).state;
  for (const id of STORY.filter((x) => x !== 'letter')) { const o = origin(s, id); assert.equal(o.points, -COST.wrong); assert.equal(o.text, cardById(id).why); }
  assert.match(origin(s, 'bell').text, /opened nothing/);
});
test('hints follow the player, cost points once and never give the answer', () => {
  const late = { ...laid(STORY.slice(0, 4)), held: 4 };
  const states = [blank(), read(), clocks(), { ...clocks(), tied: ['typed', 'beat', 'tea'] }, tied(), late, tell(laid(STORY)).state];
  assert.equal(new Set(states.map((s) => hintFor(s).key)).size, states.length);
  for (const s of states) assert.doesNotMatch(hintFor(s).text, /letter|\d\d:\d\d|descaler|drip|magnet|lamp|\b(19|22|31|34)\b/i);
  const one = takeHint(blank()); assert.equal(one.points, -COST.hint); assert.equal(takeHint(one.state).points, 0);
});
test('a damaged save is cleaned, and a good one survives unchanged', () => {
  assert.deepEqual(restore(null), blank());
  assert.deepEqual(restore({ tied: ['beat'], board: STORY, held: 8, done: true, wrong: ['clock:door', 5, 'x'] }), { ...blank(), wrong: ['clock:door'] });
  assert.deepEqual(restore({ ...tied(), board: ['bell', 'tea'], held: 8, done: true }), { ...tied(), board: ['bell', 'tea'], held: 1 });
  const s = origin(tell(laid(STORY)).state, 'letter').state; assert.deepEqual(restore(JSON.parse(JSON.stringify(s))), s);
});
test('nothing here can run or reach a network', () => {
  for (const f of ['src/challenges/evidence/night.ts', 'src/challenges/evidence/case.ts', 'src/ui/cases/EvidencePanels.tsx']) assert.doesNotMatch(readFileSync(f, 'utf8'), /fetch\(|XMLHttpRequest|WebSocket|sendBeacon|https?:|eval\(|dangerouslySet/, f);
});
