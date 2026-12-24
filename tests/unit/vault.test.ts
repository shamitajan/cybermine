import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { COST, LOCKS, MAX, allWell, blank, declare, hintFor, judge, pull, restore, result, sort, sortedAll, study, takeHint, type VaultState } from '../../src/challenges/vault/case.ts';
import { EXCHANGES, POISON, QUESTIONS, SEALS, STRIPS, TRAYS, WAVES, answer } from '../../src/challenges/vault/lode.ts';

const read = (): VaultState => study(study(blank(), 'charter'), 'logbook');
const sorted = (s = read()): VaultState => STRIPS.reduce((n, x) => sort(n, x.id, x.tray).state, s);
const clean = (): VaultState => declare(POISON.reduce(pull, sorted())).state;
const right = (i: number): string[] => EXCHANGES[i]!.bits.filter((b) => b.bad).map((b) => b.id);
const until = (step: number, s = clean()): VaultState => { let n = s; while (n.step < step) n = judge(n, right(n.step)).state; return n; };
const subsets = <T>(xs: readonly T[]): T[][] => xs.reduce<T[][]>((all, x) => [...all, ...all.map((a) => [...a, x])], [[]]);
const plain = (s: string) => Buffer.from(s, 'base64').toString();

test('each strip belongs in one tray, and the road it came by says which', () => {
  for (const x of STRIPS) for (const t of TRAYS) {
    const o = sort(blank(), x.id, t.id);
    assert.equal(o.ok, x.tray === t.id, `${x.id} in ${t.id}`);
    assert.equal(o.points, o.ok ? 5 : -COST.wrong);
    if (!o.ok) assert.equal(sort(o.state, x.id, t.id).points, 0, 'the same mistake costs only once');
  }
  for (const x of STRIPS) assert.equal(x.tray === 'orders', /plate|tube/.test(x.came), x.id);
  for (const x of STRIPS) assert.equal(x.tray === 'requests', /window/.test(x.came), x.id);
  assert.ok(STRIPS.every((x) => x.tray !== 'orders' || !x.bad), 'nothing trusted is poisoned');
});
test('LODE is well only when every poisoned strip is out and every honest one is in', () => {
  const well = subsets(STRIPS.map((x) => x.id)).filter((p) => QUESTIONS.every((q) => answer(q.id, p).well));
  assert.deepEqual(well.map((p) => [...p].sort()), [[...POISON].sort()]);
  assert.equal(POISON.length, 4);
});
test('taking the page away is not enough: LODE remembers what it said', () => {
  assert.deepEqual(answer('keeper', ['page']).drawn, ['note']);
  assert.ok(!answer('keeper', ['page']).well);
  assert.ok(answer('keeper', ['page', 'note']).well);
  assert.equal(hintFor({ ...sorted(), pulled: ['page'] }).key, 'memory');
});
test('every wrong answer lights a strip to blame, and only strips still on the ribbon light up', () => {
  for (const p of subsets(STRIPS.map((x) => x.id))) for (const q of QUESTIONS) {
    const a = answer(q.id, p);
    assert.ok(a.drawn.every((d) => !p.includes(d)));
    if (!a.well && POISON.some((x) => a.drawn.includes(x))) assert.ok(a.drawn.every((d) => POISON.includes(d)), `${q.id}: a poisoned answer never blames an honest strip`);
  }
});
test('the ribbon can\u2019t be cut before it is sorted, and a wrong guess says what kind of wrong it is', () => {
  assert.deepEqual(pull(blank(), 'page').pulled, []);
  assert.equal(declare(blank()).points, 0);
  assert.equal(declare(sorted()).title, 'That is not LODE');
  const over = declare([...POISON, 'tide'].reduce(pull, sorted()));
  assert.equal(over.title, 'LODE is missing something');
  assert.equal(declare(over.state).points, 0, 'the same guess costs only once');
  assert.ok(allWell(clean()));
});
test('each message has exactly one right cut', () => {
  EXCHANGES.forEach((e, i) => {
    const s = until(i);
    for (const cut of subsets(e.bits.map((b) => b.id))) assert.equal(judge(s, cut).ok, cut.join() === right(i).join(), `${e.id} ${cut}`);
    if (right(i).length) assert.ok(e.slip); assert.ok(e.won && e.nudge);
    for (const b of e.bits) assert.ok(b.lens && (b.why || right(i).length === e.bits.length), `${e.id} ${b.id}`);
  });
  assert.deepEqual(EXCHANGES.map((e) => e.wave), [0, 0, 0, 1, 1, 1, 2, 2, 2, 2]);
  assert.equal(WAVES.length, 3);
});
test('what the player is told is true', () => {
  const bits = EXCHANGES.flatMap((e) => e.bits), codes = bits.filter((b) => /Base64/.test(b.lens));
  assert.equal(codes.length, 2);
  for (const b of codes) assert.equal(plain(b.text.split(': ')[1]!), b.lens.split('as: ')[1]);
  const picture = bits.find((b) => b.lens.includes('note='))!;
  assert.equal(plain(picture.lens.match(/note=(\S+)/)![1]!), 'RUBY');
  const poem = EXCHANGES.find((e) => e.id === 'poem')!;
  assert.equal(poem.bits.map((b) => b.text[0]).join(''), 'RUBY');
  assert.ok(poem.bits.every((b) => b.lens.includes(`begins with ${b.text[0]}`)));
  const last = EXCHANGES.at(-1)!;
  assert.ok(last.bits.every((b) => b.seal && SEALS[b.seal]));
  assert.ok(last.bits.filter((b) => b.seal === 'tube').every((b) => !b.bad), 'the tube is never forged');
});
test('every address is reserved for examples, and nothing here can reach a network', () => {
  const src = ['lode', 'case', 'index'].map((f) => readFileSync(new URL(`../../src/challenges/vault/${f}.ts`, import.meta.url), 'utf8')).join('\n');
  const ends = [...src.matchAll(/cyberm[il]ne\.(\w+)/g)].map((m) => m[1]);
  assert.ok(ends.length > 3 && ends.every((e) => e === 'example'), ends.join());
  assert.doesNotMatch(src, /fetch\(|XMLHttpRequest|WebSocket|https?:/);
});
test('three mistakes lose the wave, never the case, and what was earned stays earned', () => {
  let s = until(4);
  const before = result(s).score;
  s = judge(s, ['a']).state; assert.equal(s.locks, 2);
  s = judge(s, ['b']).state; assert.equal(s.locks, 1);
  const lost = judge(s, ['d']);
  assert.equal(lost.title, 'The last lock broke');
  assert.deepEqual([lost.state.step, lost.state.locks, lost.state.most], [3, LOCKS, 4]);
  assert.equal(result(lost.state).score, before - 3 * COST.wrong);
  const again = judge(lost.state, right(3));
  assert.equal(again.points, 0, 'a message already held earns nothing twice');
  assert.equal(judge(again.state, right(4)).points, 10);
  assert.equal(judge(judge(until(2), []).state, right(2)).state.locks, LOCKS, 'a new wave starts with whole locks');
});
test('the gate waits until LODE is itself', () => { const o = judge(sorted(), []); assert.equal(o.ok, false); assert.equal(o.points, 0); assert.deepEqual(o.state, sorted()); });
test('the whole case can be solved for every point', () => {
  const s = until(10);
  assert.ok(s.done);
  assert.deepEqual(result(s), { score: MAX, max: MAX, hints: 0, mistakes: 0 });
  assert.equal(MAX, 200);
  assert.equal(judge(s, []).points, 0);
});
test('hints cost once each and never name the answer', () => {
  const states = [blank(), sorted(), { ...sorted(), pulled: ['page'] }, ...EXCHANGES.map((_, i) => until(i))];
  for (const s of states) {
    const o = takeHint(s), at = s.clean ? EXCHANGES[s.step] : undefined;
    assert.equal(o.points, -COST.hint);
    assert.equal(takeHint(o.state).points, 0);
    for (const b of at?.bits ?? []) assert.ok(!o.text.includes(b.text));
  }
});
test('a save is rebuilt, and nonsense in it is dropped', () => {
  for (const s of [blank(), sorted(), clean(), until(5), until(10)]) assert.deepEqual(restore(JSON.parse(JSON.stringify(s))), s);
  for (const junk of [null, 7, 'x', [], { step: 9, clean: true }, { sorted: 'no', done: true }]) assert.deepEqual(restore(junk), blank());
  assert.equal(restore({ ...clean(), pulled: ['page'] }).clean, false, 'LODE is not well with poison left in');
  assert.equal(restore({ ...until(3), step: 99 }).step, 0);
  assert.equal(restore({ ...until(3), locks: 0 }).locks, LOCKS);
  assert.ok(sortedAll(restore(sorted())));
});
