import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COST, CULPRIT, EVIDENCE, MAX, blank, canReport, examine, file, hintFor, name, readRecord, restore, result, sort, stamp, takeHint, type InboxState } from '../../src/challenges/inbox/case.ts';
import { ACTIONS, DIRECTORY, MAILS, partOf } from '../../src/challenges/inbox/mail.ts';
import { rankOf } from '../../src/core/score.ts';

const lookAt = (s: InboxState, id: string) => MAILS.find((m) => m.id === id)!.parts.reduce((n, p) => examine(n, id, p.id), s);
const gather = (s: InboxState, id: string) => MAILS.find((m) => m.id === id)!.parts.reduce((n, p) => (p.reason ? stamp(n, id, p.id, p.reason).state : n), lookAt(s, id));
function sortAll(s = blank()): InboxState {
  for (const m of MAILS) { s = gather(s, m.id); s = sort(s, m.id, m.bad ? 'quarantine' : 'deliver').state; }
  return s;
}
const RIGHT = ACTIONS.filter((a) => a.right).map((a) => a.id);

test('careful work earns every point and a Gold rank', () => {
  let s = readRecord(sortAll(), 'doorlog');
  s = name(s, CULPRIT).state;
  const end = file(s, RIGHT);
  assert.ok(end.ok && end.state.done);
  const r = result(end.state);
  assert.deepEqual(r, { score: MAX, max: MAX, hints: 0, mistakes: 0 });
  assert.equal(rankOf(r), 'Gold');
});
test('nothing can be stamped or sorted before it has been examined', () => {
  assert.equal(stamp(blank(), 'gate', 'sender', 'forged').ok, false);
  const partly = examine(blank(), 'gate', 'sender'), o = sort(partly, 'gate', 'quarantine');
  assert.equal(o.ok, false);
  assert.match(o.text, /3 parts/);
  assert.deepEqual(o.state.wrong, [], 'being too early is not a mistake');
});
test('a correct verdict without evidence is still a guess', () => {
  const o = sort(lookAt(blank(), 'gate'), 'gate', 'quarantine');
  assert.equal(o.ok, false);
  assert.equal(o.points, -COST.sort);
  assert.deepEqual(o.state.sorted, []);
});
test('wrong stamps cost points once, and explain themselves', () => {
  const s = lookAt(blank(), 'archive'), first = stamp(s, 'archive', 'friday', 'pressure');
  assert.equal(first.points, -COST.stamp);
  assert.equal(first.text, partOf('archive', 'friday').why);
  const again = stamp(first.state, 'archive', 'friday', 'pressure');
  assert.equal(again.points, 0);
  assert.equal(result(again.state).mistakes, 1);
});
test('a wrong stamp on a real clue does not give the answer away', () => {
  for (const m of MAILS) for (const p of m.parts) if (p.reason) {
    const o = stamp(examine(blank(), m.id, p.id), m.id, p.id, p.reason === 'file' ? 'link' : 'file');
    assert.ok(!o.text.includes(p.why), `${m.id}/${p.id}`);
  }
});
test('real mail cannot be quarantined and traps cannot be delivered', () => {
  for (const m of MAILS) {
    const o = sort(gather(blank(), m.id), m.id, m.bad ? 'deliver' : 'quarantine');
    assert.equal(o.ok, false, m.id);
    assert.deepEqual(o.state.sorted, [], m.id);
  }
});
test('the report needs the door log, the right message and the right steps', () => {
  const s = sortAll();
  assert.equal(canReport(s), false);
  const ready = readRecord(s, 'doorlog');
  const wrong = name(ready, 'parcel');
  assert.equal(wrong.points, -COST.report);
  assert.equal(file(ready, RIGHT).ok, false, 'the message comes first');
  const named = name(ready, CULPRIT).state;
  assert.equal(file(named, [...RIGHT, 'delete']).points, -COST.report);
  const short = file(named, RIGHT.slice(1));
  assert.equal(short.ok, false);
  assert.equal(short.points, 0, 'an unfinished list is not a mistake');
});
test('hints point at where to look, cost points once, and never name the stamp', () => {
  const s = readRecord(lookAt(blank(), 'gate'), 'directory'), one = takeHint(s, 'gate'), two = takeHint(one.state, 'gate');
  assert.equal(one.points, -COST.hint);
  assert.equal(two.points, 0);
  let t = readRecord(blank(), 'directory');
  for (const m of MAILS) {
    t = lookAt(t, m.id);
    assert.doesNotMatch(hintFor(t, m.id).text, /forged|disguised|dangerous|pressure|secret|quarantine|trap/i);
  }
});
test('the score never goes below zero', () => {
  let s = blank();
  for (const m of MAILS) { s = lookAt(s, m.id); s = sort(s, m.id, m.bad ? 'deliver' : 'quarantine').state; }
  assert.equal(result(s).score, 0);
});
test('a damaged save is cleaned, and a good one survives unchanged', () => {
  assert.deepEqual(restore(null), blank());
  assert.deepEqual(restore({ stamps: ['gate/sender', 'archive/file', 7], sorted: ['nope', 'gate'], wrong: ['stamp:x', 'junk'], done: 'yes' }), { ...blank(), stamps: ['gate/sender'], sorted: ['gate'], wrong: ['stamp:x'] });
  const s = sortAll();
  assert.deepEqual(restore(JSON.parse(JSON.stringify(s))), s);
});
test('every address and link uses a domain reserved for examples', () => {
  const text = JSON.stringify([MAILS, DIRECTORY]);
  for (const d of text.match(/[\w-]+(\.[\w-]+)+(?=[/"\s.,])/g) ?? []) if (!/\.(pdf|exe)$/.test(d)) assert.match(d, /\.(example|test)$/, d);
});
test('each kind of evidence appears, and every message has something harmless to weigh or prove', () => {
  assert.deepEqual([...new Set(MAILS.flatMap((m) => m.parts.map((p) => p.reason)).filter(Boolean))].sort(), ['file', 'forged', 'link', 'pressure', 'secret']);
  for (const m of MAILS) {
    assert.equal(m.bad, m.parts.some((p) => p.reason), m.id);
    for (const p of m.parts) if (p.kind === 'link' || p.kind === 'phrase') assert.ok(m.body.join().includes(`{${p.id}}`), `${m.id}/${p.id}`);
  }
  assert.equal(EVIDENCE.length, 10);
});
