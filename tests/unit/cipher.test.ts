import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ACCESS_KEY, COST, MAX, MESSAGES, PLAIN, SHIFTS, blank, current, hintFor, light, read, restore, result, takeHint, textOf, turn, unlock, type CipherState } from '../../src/challenges/cipher/case.ts';
import { PER_LETTER, PER_SIGN, caesar, decode, encode, lamps, letters } from '../../src/challenges/cipher/codes.ts';
import { cipher } from '../../src/challenges/cipher/index.ts';

const use = (s: CipherState, object: string) => restore(cipher.use(object, s).saved ?? s);
const upTo = (n: number): CipherState => {
  let s = use(blank(), 'wheel');
  if (n > 0) s = use(turn(s, SHIFTS.first).state, 'chart');
  if (n > 1) s = use(light(s, PER_SIGN, PER_LETTER).state, 'clock');
  return s;
};

test('the codes agree with the platform\u2019s own Base64 and undo themselves', () => {
  for (const t of [...PLAIN, 'A', 'AB', 'CYBERMINE']) {
    assert.equal(encode(t), Buffer.from(t).toString('base64'));
    assert.equal(decode(encode(t)), t);
    for (let n = 0; n < 26; n++) assert.equal(caesar(caesar(t, n), -n), t);
  }
  assert.equal(caesar('XYZ', 3), 'ABC');
  assert.equal(decode('Q1lCRVJNSU5F'), 'CYBERMINE', 'the runestone outside');
  assert.equal(letters(lamps('TE9P', 6), 8), 'LOO');
});
test('the case can be solved from its own clues, for every point', () => {
  let s = blank();
  for (const o of ['bust', 'bookcase', 'wheel']) s = use(s, o);
  s = turn(s, SHIFTS.first).state;
  s = use(s, 'chart');
  s = light(s, PER_SIGN, PER_LETTER).state;
  s = use(s, 'clock');
  assert.equal(textOf(s, 2), MESSAGES[2]);
  s = light(s, PER_SIGN, PER_LETTER).state;
  assert.equal(textOf(s, 2), caesar(PLAIN[2], SHIFTS.last));
  s = turn(s, SHIFTS.last).state;
  const end = unlock(s, ' ember lantern ');
  assert.ok(end.ok && end.state.done);
  assert.deepEqual(result(end.state), { score: MAX, max: MAX, hints: 0, mistakes: 0 });
  assert.equal(MAX, 200);
});
test('each hiding place is empty until the message before it has been read', () => {
  assert.ok(!use(blank(), 'chart').read.includes('slip'));
  assert.ok(!use(upTo(0), 'clock').read.includes('card'));
  assert.ok(use(upTo(1), 'chart').read.includes('slip'));
  assert.ok(upTo(2).read.includes('card'));
  assert.equal(current(turn(use(blank(), 'wheel'), 3).state), null, 'the next message has to be found first');
});
test('only one setting reads each message, and every wrong one costs points once', () => {
  assert.deepEqual([...Array(26).keys()].filter((n) => turn(upTo(0), n).ok), [3]);
  const cuts = [4, 5, 6, 7, 8].flatMap((a) => [5, 6, 7, 8].filter((b) => light(upTo(1), a, b).ok).map((b) => [a, b]));
  assert.deepEqual(cuts, [[6, 8]]);
  const once = turn(upTo(0), 9), twice = turn(once.state, 9);
  assert.equal(once.points, -COST.wrong);
  assert.equal(twice.points, 0);
});
test('the wrong tool explains why it does not fit', () => {
  assert.match(light(upTo(0), 6, 8).text, /capitals/);
  assert.match(turn(upTo(1), 3).text, /numbers/);
  assert.match(turn(upTo(2), 7).text, /different alphabet/, 'the outer layer comes off first');
});
test('the chest cannot be guessed early, and wants only the key', () => {
  assert.equal(unlock(upTo(2), ACCESS_KEY).state.done, false);
  const s = turn(light(upTo(2), 6, 8).state, 7).state;
  assert.equal(unlock(s, 'open sesame').points, -COST.wrong);
  assert.equal(unlock(s, PLAIN[2]).points, 0);
  assert.equal(unlock(s, '').points, 0);
});
test('hints cost points once and never give a setting or an answer', () => {
  const states = [blank(), upTo(0), { ...upTo(0), read: ['tape', 'bust'] }, turn(upTo(0), 3).state, upTo(1), read(upTo(1), 'book'), light(upTo(1), 6, 8).state, upTo(2), light(upTo(2), 6, 8).state];
  for (const s of states) assert.doesNotMatch(hintFor(s).text, /\b(three|seven|six|eight|\d+|ember|lantern|behind)\b/i);
  assert.equal(new Set(states.map((s) => hintFor(s).key)).size, states.length);
  const one = takeHint(upTo(0));
  assert.equal(one.points, -COST.hint);
  assert.equal(takeHint(one.state).points, 0);
});
test('a damaged save is cleaned, and a good one survives unchanged', () => {
  assert.deepEqual(restore('nonsense'), blank());
  assert.deepEqual(restore({ solved: 9, done: true, read: ['tape', 'x'], unwrapped: true, wrong: ['wheel:0:4', 'x'] }), { ...blank(), read: ['tape'], wrong: ['wheel:0:4'] });
  const s = light(upTo(2), 6, 8).state;
  assert.deepEqual(restore(JSON.parse(JSON.stringify(s))), s);
});
