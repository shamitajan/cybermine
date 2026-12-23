import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { COST, MAX, THREADS, allMended, blank, book, endPasses, hintFor, login, mend, pin, restore, result, study, takeHint, trace, type WebState } from '../../src/challenges/web/case.ts';
import { PASSES, REQUESTS } from '../../src/challenges/web/records.ts';
import { BOOKINGS, KEEPER, MENDS, ask, readName, readNote, tryMends, type ThreadId } from '../../src/challenges/web/site.ts';

const RIGHT = Object.fromEntries(THREADS.map((t) => [t.id, MENDS[t.id].filter((m) => m.right).map((m) => m.id)])) as Record<ThreadId, string[]>;
const traced = (): WebState => REQUESTS.filter((r) => r.cut).reduce((s, r) => trace(s, r.id).state, study(study(blank(), 'book'), 'spider'));
const proved = (): WebState => login(pin(book(traced(), 'x\' OR \'a\'=\'a').state, '<script>ringBell()</script>').state, KEEPER.name, KEEPER.password).state;
const mended = (): WebState => THREADS.reduce((s, t) => mend(s, t.id, RIGHT[t.id]).state, proved());

test('the desk answers names, and is fooled exactly where a real one would be', () => {
  const names = (n: string) => ask(n).rows.map((r) => r.name);
  for (const b of BOOKINGS) assert.deepEqual(names(b.name.replaceAll('\'', '\'\'')), [b.name], 'a doubled mark is one mark in a name');
  assert.deepEqual(names('Nobody'), []);
  for (const n of ['x\' OR \'a\'=\'a', '\' OR \'\'=\'', '\' OR name=name --', 'Fen\' OR \'a\'=\'a\' --']) assert.equal(names(n).length, BOOKINGS.length, n);
  assert.deepEqual(names('Silka\' --'), ['Silka']);
  assert.deepEqual(names('Fen\' AND \'a\'=\'a'), ['Fen']);
  assert.deepEqual(names('Fen\' OR name=\'Orla'), ['Fen', 'Orla']);
  assert.deepEqual(names('x\' OR \'a\'=\'a\' AND name=\'Fen'), ['Fen'], 'AND binds before OR');
  assert.match(ask('Nell O\'Hara').error!, /./);
  assert.match(ask('Fen\'').error!, /never closed/);
  for (const n of ['\' OR', '\' OR OR --', 'a\' \'b', '\'\'\'', '\' = = --', '\' OR a=\'a']) assert.ok(ask(n).error, n);
});
test('the colours show what the desk will really do with a name', () => {
  assert.deepEqual(readName('Fen'), [{ text: 'Fen', as: 'words' }]);
  assert.deepEqual(readName('x\' OR \'a\'=\'a').map((p) => p.as), ['words', 'order', 'words', 'order', 'words']);
  assert.deepEqual(readName('Fen\' --\'').at(-1), { text: '--\'', as: 'ignored' });
  for (const n of ['Fen', 'x\' OR \'a\'=\'a', 'O\'\'Hara', '\' --x']) assert.equal(readName(n).map((p) => p.text).join(''), n, 'nothing is lost');
});
test('the spider obeys whole orders and reads everything else', () => {
  assert.deepEqual(readNote('I <3 the spider'), { pieces: [{ text: 'I <3 the spider', as: 'words' }], says: 'I <3 the spider', does: [] });
  assert.deepEqual(readNote('Hello <script>ringBell()</script>').does, ['ringBell()']);
  assert.deepEqual(readNote('<script>ringBell()').does, [], 'an order that never ends is never carried out');
  assert.deepEqual(readNote('ringBell()').does, []);
  assert.equal(readNote('<b>Hello</b>').says, 'Hello');
});
test('nothing the player writes can run or reach a network', () => {
  for (const f of ['src/challenges/web/site.ts', 'src/challenges/web/case.ts', 'src/ui/cases/WebPanels.tsx']) {
    const code = readFileSync(f, 'utf8');
    assert.doesNotMatch(code, /\beval\(|new Function|dangerouslySetInnerHTML|innerHTML|fetch\(|XMLHttpRequest|WebSocket|sendBeacon|import\(/, f);
  }
});
test('each request travels encoded as a real one would', () => {
  for (const id of ['fen', 'dot', 'nell', 'orla', 'odd', 'note']) {
    const r = REQUESTS.find((q) => q.id === id)!;
    assert.equal(new URLSearchParams(r.raw).get(r.label), r.plain, id);
  }
  assert.deepEqual(REQUESTS.map((r) => (r.time > '12:00' ? '0' : '1') + r.time), REQUESTS.map((r) => (r.time > '12:00' ? '0' : '1') + r.time).sort(), 'in order through the night');
});
test('the whole case can be solved for every point', () => {
  const s = mended();
  assert.ok(allMended(s));
  const end = endPasses(s, PASSES.filter((p) => p.bad).map((p) => p.id));
  assert.ok(end.ok && end.state.done);
  assert.deepEqual(result(end.state), { score: MAX, max: MAX, hints: 0, mistakes: 0 });
  assert.equal(MAX, 200);
});
test('honest requests cost points once, with the reason', () => {
  for (const r of REQUESTS.filter((q) => !q.cut)) {
    const one = trace(blank(), r.id), two = trace(one.state, r.id);
    assert.equal(one.points, -COST.wrong);
    assert.equal(one.text, r.why);
    assert.equal(two.points, 0);
  }
});
test('no step can be skipped, and experiments are free', () => {
  assert.deepEqual(book(blank(), 'x\' OR \'a\'=\'a').state, blank());
  assert.deepEqual(pin(blank(), '<script>ringBell()</script>').state, blank());
  assert.deepEqual(login(blank(), KEEPER.name, KEEPER.password).state, blank());
  for (const t of THREADS) assert.deepEqual(mend(traced(), t.id, RIGHT[t.id]).state, traced());
  assert.deepEqual(endPasses(proved(), ['fen', 'silka-b']).state, proved());
  let s = traced();
  for (const n of ['Fen', 'Fen\'', 'Nobody']) s = book(s, n).state;
  for (const n of ['Hello', '<b>Hello</b>', '<script>Hello</script>', '<script>']) s = pin(s, n).state;
  s = login(login(s, 'admin', 'x').state, 'silka', 'x').state;
  assert.deepEqual(s, traced());
});
test('only the right mend passes every visitor, and the test bench agrees with the rules', () => {
  for (const t of ['desk', 'board'] as const) for (const m of MENDS[t]) {
    assert.equal(tryMends(t, [m.id]).every((r) => r.ok), !!m.right, m.id);
    assert.equal(mend(proved(), t, [m.id]).ok, !!m.right, m.id);
  }
  const all = MENDS.door.map((m) => m.id);
  for (let bits = 1; bits < 2 ** all.length; bits++) {
    const chosen = all.filter((_, i) => bits & (1 << i)), o = mend(proved(), 'door', chosen);
    assert.equal(o.ok, chosen.length === 3 && RIGHT.door.every((r) => chosen.includes(r)), chosen.join());
    if (o.ok) assert.ok(tryMends('door', chosen).every((r) => r.ok));
    if (o.points < 0) assert.ok(chosen.some((c) => !RIGHT.door.includes(c)), 'an incomplete set is not a mistake');
  }
});
test('ending an honest pass is a mistake, and one stolen pass is not enough', () => {
  assert.equal(endPasses(mended(), ['silka-a', 'silka-b', 'fen']).points, -COST.wrong);
  const half = endPasses(mended(), ['silka-b']);
  assert.ok(!half.ok && half.points === 0 && !half.state.done);
});
test('hints cost points once, follow the player, and never give an answer', () => {
  const states = [blank(), traced(), proved(), mended()], seen = new Set<string>();
  for (const s of states) for (const t of [null, ...THREADS.map((x) => x.id)]) { const h = hintFor(s, t); seen.add(h.key); assert.doesNotMatch(h.text, /02:|"?pavilion"?\b.*password|<script>|OR 'a'|escape|parameter|separate/, h.key); }
  assert.equal(seen.size, 10);
  const one = takeHint(blank(), 'board');
  assert.equal(one.points, -COST.hint);
  assert.equal(takeHint(one.state, 'board').points, 0);
});
test('a damaged save is cleaned, and a good one survives unchanged', () => {
  assert.deepEqual(restore('nonsense'), blank());
  assert.deepEqual(restore({ read: ['book', 'x'], traced: ['desk', 'moon'], proved: ['desk', 'door'], mended: ['door'], wrong: ['trace:fen', 'x'], done: true }), { ...blank(), read: ['book'], traced: ['desk'], proved: ['desk'], wrong: ['trace:fen'] });
  assert.deepEqual(restore(JSON.parse(JSON.stringify(mended()))), mended());
});
