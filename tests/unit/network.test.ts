import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ACTIONS, COST, MAX, accuse, accuseName, blank, call, contain, hintFor, lock, ready, restore, result, study, takeHint, type NetworkState } from '../../src/challenges/network/case.ts';
import { CALLS, CARD, CULPRIT, DOORS, HIDEOUTS, LEASES, LOOKUPS, MACHINES, PORTS, SIZES, WINDOW, clock, filter, rhythm, send, type Filter } from '../../src/challenges/network/wire.ts';

const BEAT: Filter = { from: CULPRIT.address, port: 443, size: 'small' };
const heard = (): NetworkState => lock(study(study(blank(), 'card'), 'leases'), BEAT).state;
const known = (): NetworkState => call(accuseName(heard(), 'line-a').state, 'half', 'ACK', 'urn', 23).state;
const caught = (): NetworkState => accuse(known(), 'urn').state;

test('exactly one conversation in the night is a heartbeat, however the dials are set', () => {
  const beats: Filter[] = [];
  for (const from of [null, ...MACHINES.map((m) => m.address)]) for (const port of [null, ...PORTS.map((p) => p.port)]) for (const size of [null, ...SIZES.map((x) => x.id)]) {
    const f = { from, port, size }, o = lock(blank(), f);
    if (o.ok) beats.push(f);
    else assert.equal(o.points, rhythm(filter(f)).steady && rhythm(filter(f)).from.length === 1 ? -COST.wrong : 0, JSON.stringify(f));
  }
  assert.deepEqual(beats, [{ ...BEAT, port: null }, BEAT]);
});
test('the heartbeat is steady, starts after the break-in and moves house once', () => {
  const r = rhythm(filter(BEAT)), first = filter(BEAT)[0]!;
  assert.deepEqual([r.shortest, r.longest, r.sizes, r.ports], [60, 60, [312], [443]]);
  assert.deepEqual(r.to, [...HIDEOUTS]);
  assert.equal(clock(first.at), '02:51');
  for (const l of LOOKUPS.filter((x) => x.bad)) assert.equal(clock(CALLS.find((c) => c.to === l.answer)!.at) >= l.time, true, 'it asks before it calls');
  assert.ok(CALLS.every((c, i) => c.at >= 0 && c.at < WINDOW && (!i || c.at >= CALLS[i - 1]!.at)));
  assert.ok(CALLS.filter((c) => c.from === CULPRIT.address && c.at >= 1260 && c.size < 500).every((c) => c.size === 312));
});
test('the story told by the leases, the names and the traffic agrees', () => {
  const [before, after] = LEASES.map((l) => new Map(l.rows));
  assert.equal(after!.get(CULPRIT.address), CULPRIT.tag);
  assert.equal(before!.get(CULPRIT.address), MACHINES.find((m) => m.id === 'printer')!.tag, 'the old lease points at the wrong machine');
  for (const l of LEASES) assert.equal(new Set(l.rows.map((r) => r[1])).size, MACHINES.length);
  assert.equal(new Set(LOOKUPS.filter((l) => l.bad).map((l) => l.name)).size, 1);
  assert.deepEqual(LOOKUPS.filter((l) => l.bad).map((l) => l.answer), [...HIDEOUTS]);
});
test('every outside address is one reserved for examples, and nothing here can reach a network', () => {
  for (const a of [...CALLS.map((c) => c.to), ...LOOKUPS.map((l) => l.answer)]) assert.match(a, /^(198\.51\.100|203\.0\.113)\.\d+$/);
  for (const l of LOOKUPS) assert.match(l.name, /\.example$/);
  for (const f of ['src/challenges/network/wire.ts', 'src/challenges/network/case.ts', 'src/ui/cases/NetworkPanels.tsx']) assert.doesNotMatch(readFileSync(f, 'utf8'), /fetch\(|XMLHttpRequest|WebSocket|sendBeacon|https?:|import\(/, f);
});
test('a connection opens in three steps and no other way', () => {
  assert.deepEqual(send('idle', 'SYN', 'printer', 80), { line: 'half', reply: 'SYN-ACK', said: send('idle', 'SYN', 'printer', 80).said });
  assert.equal(send('half', 'ACK', 'printer', 80).line, 'open');
  assert.equal(send('idle', 'ACK', 'printer', 80).reply, 'RST');
  assert.equal(send('idle', 'SYN', 'printer', 23).reply, 'RST');
  assert.deepEqual([send('open', 'FIN', 'printer', 80).reply, send('open', 'FIN', 'printer', 80).line], ['FIN-ACK', 'idle']);
  const extra = MACHINES.flatMap((m) => DOORS.filter((d) => send('idle', 'SYN', m.id, d.port).reply === 'SYN-ACK' && !CARD[m.id]!.includes(d.port)).map((d) => `${m.id}:${d.port}`));
  assert.deepEqual(extra, ['urn:23'], 'one door is not on the card');
});
test('the whole case can be solved for every point, by either road', () => {
  const end = contain(caught(), 'cable');
  assert.ok(end.state.done);
  assert.deepEqual(result(end.state), { score: MAX, max: MAX, hints: 0, mistakes: 0 });
  assert.equal(MAX, 200);
  const other = accuseName(call(heard(), 'half', 'ACK', 'urn', 23).state, 'line-b').state;
  assert.deepEqual(other, known());
});
test('nothing can be skipped, and a second look earns nothing', () => {
  assert.equal(accuseName(blank(), 'line-a').state.named, false);
  assert.equal(call(blank(), 'half', 'ACK', 'urn', 23).state.knocked, false);
  assert.equal(ready(heard()), false);
  for (const m of MACHINES) assert.deepEqual(accuse(heard(), m.id).state, heard(), 'accusing early is refused, not punished');
  assert.deepEqual(contain(known(), 'cable').state, known());
  assert.equal(call(known(), 'half', 'ACK', 'urn', 23).points, 0);
  assert.equal(lock(heard(), BEAT).points, 0);
});
test('wrong turns cost points once and say why', () => {
  for (const m of MACHINES.filter((x) => x.id !== 'urn')) { const one = accuse(known(), m.id); assert.equal(one.points, -COST.wrong); assert.equal(accuse(one.state, m.id).points, 0); }
  assert.match(accuse(known(), 'printer').text, /02:46/);
  for (const a of ACTIONS.filter((x) => !x.right)) assert.equal(contain(caught(), a.id).points, -COST.wrong);
  for (const l of LOOKUPS.filter((x) => !x.bad)) assert.equal(accuseName(heard(), l.id).text, l.why);
});
test('hints follow the player, cost points once and never give the answer', () => {
  const states = [blank(), study(blank(), 'card'), heard(), accuseName(heard(), 'line-a').state, { ...known(), read: [] }, known(), caught()];
  assert.equal(new Set(states.map((s) => hintFor(s, null).key)).size, states.length);
  for (const s of states) for (const at of ['scope', 'names', 'box', null] as const) assert.doesNotMatch(hintFor(s, at).text, /\burn\b|10\.4|443|\b23\b|harbour|5E|unplug|cable/i);
  assert.equal(hintFor(heard(), 'box').key, 'knocked');
  const one = takeHint(blank(), 'scope');
  assert.equal(one.points, -COST.hint);
  assert.equal(takeHint(one.state, 'scope').points, 0);
});
test('a damaged save is cleaned, and a good one survives unchanged', () => {
  assert.deepEqual(restore('nonsense'), blank());
  assert.deepEqual(restore({ heard: false, named: true, caught: true, done: true, read: ['card', 'x'], wrong: ['scope:mast', 'x'] }), { ...blank(), read: ['card'], wrong: ['scope:mast'] });
  assert.deepEqual(restore(JSON.parse(JSON.stringify(caught()))), caught());
});
