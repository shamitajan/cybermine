import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CAST, NPC_SCRIPTS, OBJECT_SCRIPTS } from '../../src/content/dialogue.ts';
import { ROOMS } from '../../src/content/rooms.ts';
import { NPCS, OBJECTS } from '../../src/content/world.ts';
import { advance, begin, choose, moveCursor } from '../../src/core/dialogue.ts';
import { metFlag, objective, roomStatus, solvedFlag } from '../../src/core/progression.ts';
import { emptySave, parseSave } from '../../src/core/storage.ts';

const flags = (...f: string[]) => new Set(f);

test('dialogue reads through, offers topics, then closes', () => {
  let s = begin([{ sets: 'heard', lines: [{ who: 'pip', text: 'a' }, { who: 'pip', text: 'b' }], topics: [{ label: 'why', sets: 'asked', lines: [{ who: 'pip', text: 'c' }] }] }], flags())!;
  s = advance(s).state!;
  assert.equal(s.lines[s.index]!.text, 'b');
  const end = advance(s);
  assert.deepEqual(end.raised, ['heard']);
  assert.ok(end.state!.choosing);
  const topic = choose(end.state!, 0);
  assert.equal(topic.state!.lines[0]!.text, 'c');
  const back = advance(topic.state!);
  assert.deepEqual(back.raised, ['asked']);
  assert.equal(back.state!.cursor, 1, 'the cursor rests on goodbye once every topic is asked');
  assert.equal(advance(back.state!).state, null);
  assert.equal(moveCursor(back.state!, 1).cursor, 0);
});
test('every resident and object has something to say in every state', () => {
  const all = ['briefed', 'ready', ...NPCS.map((n) => metFlag(n.id))];
  for (const f of [flags(), flags('briefed'), flags(...all)]) {
    for (const n of NPCS) assert.ok(begin(NPC_SCRIPTS[n.id], f), n.id);
    for (const o of OBJECTS) assert.ok(begin(OBJECT_SCRIPTS[o.id], f), o.id);
  }
});
test('every speaker is in the cast', () => {
  for (const c of [...Object.values(NPC_SCRIPTS), ...Object.values(OBJECT_SCRIPTS)].flat()) for (const l of [...c.lines, ...(c.topics ?? []).flatMap((t) => t.lines)]) assert.ok(CAST[l.who], l.who);
});
test('the first case is open from the very start, and the briefing leads straight to it', () => {
  assert.equal(objective(flags()).title, 'Report for duty');
  assert.equal(roomStatus('inbox', flags()), 'open');
  assert.equal(begin(NPC_SCRIPTS.chief, flags())!.pending[0], 'briefed');
  const o = objective(flags('briefed'));
  assert.equal(o.title, 'Case 01: The Inbox');
  assert.deepEqual(o.targets, [{ building: 'inbox' }]);
  assert.equal(roomStatus('cipher', flags('briefed', 'ready')), 'locked');
});
test('someone who solves the first case before meeting the chief is still briefed', () => {
  const c = begin(NPC_SCRIPTS.chief, flags(solvedFlag('inbox')))!;
  assert.equal(c.pending[0], 'briefed');
  assert.match(c.lines[0]!.text, /already/);
});
test('each solved room unlocks only the next', () => {
  const f = flags('ready', solvedFlag('inbox'));
  assert.deepEqual(ROOMS.map((r) => roomStatus(r.id, f)), ['solved', 'open', 'locked', 'locked', 'locked', 'locked']);
});
test('saves survive a round trip and damaged ones are discarded', () => {
  const s = { ...emptySave(), flags: ['briefed'], position: { x: 1, y: 2 }, muted: true };
  assert.deepEqual(parseSave(JSON.stringify(s)), s);
  for (const bad of [null, '', '{', 'null', '[]', '{"version":9}', '{"version":1,"flags":[3],"position":{"x":"a"}}']) assert.deepEqual(parseSave(bad), emptySave());
});
