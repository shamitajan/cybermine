import { expect, type Page, type TestInfo } from '@playwright/test';
import { ACTIONS, MAILS } from '../../src/challenges/inbox/mail.ts';
import { STORY } from '../../src/challenges/evidence/night.ts';
import { EXCHANGES, STRIPS } from '../../src/challenges/vault/lode.ts';
import { ACHIEVEMENTS } from '../../src/content/achievements.ts';
import { CAST } from '../../src/content/dialogue.ts';
import { ROOMS, roomById } from '../../src/content/rooms.ts';
import { AREA_NAMES, CELL, NPCS, OBJECTS, WORLD_H, WORLD_W, type RoomId } from '../../src/content/world.ts';
import { sector } from '../../src/core/navigation.ts';
import { RouteFinder } from '../../src/game/route.ts';
import { POSTED, buildCollisionMap } from '../../src/game/solids.ts';
import { chooseOnMap, finishTalking, followCompass, go, goInside, heading, mode, newPlayer, read, test, use } from './helpers.ts';

/**
 * The whole game, as one player would meet it: nothing saved, nothing skipped, and only the keys and buttons a player has.
 * The other files start each case from a prepared save. These are what prove that the cases join up.
 */

type Spot = [number, number];
let began = 0;
/** What happened, for the record. Set PLAYTHROUGH=1 to print it and keep a picture of each step. */
async function log(page: Page, info: TestInfo, what: string, picture?: string) {
  if (!process.env.PLAYTHROUGH) return;
  console.log(`[${String(Math.round((Date.now() - began) / 1000)).padStart(4)}s] ${what}`);
  if (picture) await page.screenshot({ path: info.outputPath(`${picture}.png`) });
}
const click = (page: Page, what: string, v: string | number) => page.locator(`[data-${what}="${v}"]`).first().click();
const press = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).first().click();
const note = (page: Page) => page.locator('.note');
/** The music this moment calls for. Whether it is heard is tested in audio.spec.ts. */
const music = async (page: Page, name: string | null) => expect(await page.evaluate(() => (window as unknown as { cybermine: { audio(): { wanted: string | null } } }).cybermine.audio().wanted)).toBe(name);
const shut = async (page: Page) => { await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0); };

async function reload(page: Page) {
  await page.reload();
  await mode(page, 'title');
  await press(page, 'Continue investigation');
  await mode(page, 'play');
}
/** Reload in the middle of a case, walk back in, and find the work as it was left. */
async function reloadInside(page: Page, id: RoomId) {
  const strip = await page.locator('.strip').textContent(), points = (await read(page)).flags.length;
  await reload(page);
  // Places are saved to the nearest pixel, which can leave a player who stopped at the very edge of the door's reach a step short.
  await followCompass(page, roomById(id).name);
  await goInside(page, id);
  await expect(page.locator('.strip')).toHaveText(strip!);
  expect((await read(page)).flags).toHaveLength(points);
  expect((await read(page)).talking).toBe(false);
}
async function enter(page: Page, info: TestInfo, id: RoomId) {
  const r = roomById(id);
  await expect(page.locator('.mission')).toContainText(`Case ${r.number}: ${r.name}`);
  await followCompass(page, r.name);
  await log(page, info, `walked to Case ${r.number}`, `${r.number}-door`);
  await goInside(page, id);
  await music(page, id);
  await expect(page.locator('.dialogue')).toBeVisible();
  await finishTalking(page);
  await log(page, info, `inside: ${await page.locator('.strip').textContent()}`, `${r.number}-room`);
}
/** Read the result, take the key, check every record of it, walk out, and reload. */
async function closeAndLeave(page: Page, info: TestInfo, id: RoomId, score: number, ...way: Spot[]) {
  const i = ROOMS.findIndex((r) => r.id === id), r = ROOMS[i]!, next = ROOMS[i + 1]!, end = page.getByRole('dialog', { name: `Case ${r.number} closed` });
  await expect(end).toContainText(`${score}/200`);
  await log(page, info, `CASE ${r.number} CLOSED: ${await end.locator('dl').innerText().then((t) => t.replace(/\s+/g, ' '))}`, `${r.number}-closed`);
  await press(page, 'Take the key');
  await expect(page.locator('.toasts')).toContainText(`Case ${next.number} unlocked`);
  await go(page, ...way);
  await use(page, AREA_NAMES[r.area]);
  await expect.poll(async () => (await read(page)).place, { timeout: 20_000 }).toBe('island');
  await music(page, 'overworld');
  await reload(page);
  await page.keyboard.press('c');
  const file = page.getByRole('dialog', { name: 'Case file' });
  await expect(file.locator('.cases')).toContainText(`${r.name}Gold ${score}/200`);
  await expect(file.locator('.awards .won')).toContainText([ACHIEVEMENTS.find((a) => a.id === id)!.name]);
  await shut(page);
  await page.keyboard.press('m');
  const places = page.getByRole('list', { name: 'Destinations' });
  for (const [k, e] of ROOMS.entries()) await expect(places.getByRole('button', { name: `${e.number} ${e.name}` })).toContainText(k <= i ? 'Solved' : k === i + 1 ? 'Unlocked' : 'Locked');
  await page.keyboard.press('m');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await log(page, info, `records, map and next door are right after a reload`);
}

// --- The six cases, each with a wrong answer, a hint and a reload on the way ---

const byTheEye: Spot[] = [[216, 182], [216, 118], [184, 118]];
async function inbox(page: Page) {
  const mail = async (id: string) => {
    const m = MAILS.find((e) => e.id === id)!;
    await click(page, 'mail', id);
    for (const p of m.parts) {
      await page.locator(`.letter [data-part=${p.id}]`).click();
      if (p.reason) { await click(page, 'stamp', p.reason); await expect(page.locator('.evidence')).toContainText(p.why); }
    }
    await press(page, m.bad ? /^Quarantine$/ : /^Deliver$/);
    await expect(page.locator('.outcome')).toBeVisible();
  };
  await go(page, [168, 118]);
  await use(page, 'the mail terminal');
  await click(page, 'mail', 'archive');
  await page.locator('.letter [data-part=friday]').click();
  await click(page, 'stamp', 'pressure');
  await expect(note(page)).toContainText('Nothing wrong here-5');
  await press(page, 'Ask Pip');
  await expect(note(page)).toContainText('Pip-5');
  for (const m of MAILS.slice(0, 4)) await mail(m.id);
  await shut(page);
  await reloadInside(page, 'inbox');
  await go(page, [168, 118]);
  await use(page, 'the mail terminal');
  for (const m of MAILS.slice(4)) await mail(m.id);
  await shut(page);
  await go(page, [274, 114]);
  await use(page, 'the door log');
  await shut(page);
  await go(page, [168, 118]);
  await use(page, 'the mail terminal');
  await page.locator('.to-report').click();
  await click(page, 'suspect', 'gate');
  for (const a of ACTIONS) if (a.right) await click(page, 'action', a.id);
  await press(page, 'File the report');
}
async function cipher(page: Page) {
  const dial = async (name: string, to: number) => { while (Number(await page.locator(`[data-dial="${name}"]`).textContent()) < to) await press(page, `${name}: more`); };
  const look = async (label: string) => { await use(page, label); await expect(page.locator('.dialogue')).toBeVisible(); await finishTalking(page); };
  const bench: Spot = [160, 172], hall: Spot = [160, 202], lever = () => press(page, 'Pull the lever');
  await go(page, hall, [104, 202], [104, 112]);
  await look('the bust');
  await go(page, [160, 114]);
  await look('the cipher wheel');
  await go(page, [104, 114], [104, 202], hall, bench);
  await use(page, 'the bench');
  await lever();
  await expect(note(page)).toContainText('Moved back 0-5');
  await press(page, 'Ask Quill');
  await expect(note(page)).toContainText('Quill-5');
  await dial('Move back', 3);
  await lever();
  await expect(note(page)).toContainText('+40');
  await shut(page);
  await reloadInside(page, 'cipher');
  await go(page, hall, [242, 202], [242, 102], [224, 102]);
  await look('the star chart');
  await go(page, [242, 102], [242, 202], hall, bench);
  await use(page, 'the bench');
  await page.getByRole('tab', { name: 'Lamp machine' }).click();
  await dial('Lamps per sign', 6); await dial('Lamps per letter', 8);
  await lever();
  await expect(note(page)).toContainText('LOOK BEHIND THE CLOCK');
  await shut(page);
  await go(page, hall, [242, 202], [242, 112], [274, 108]);
  await look('the tall clock');
  await go(page, [242, 112], [242, 202], hall, bench);
  await use(page, 'the bench');
  await page.getByRole('tab', { name: 'Lamp machine' }).click();
  await dial('Lamps per sign', 6); await dial('Lamps per letter', 8);
  await lever();
  await page.getByRole('tab', { name: 'Letter wheel' }).click();
  await dial('Move back', 7);
  await lever();
  await expect(page.locator('.slip.read').last()).toContainText('EMBER LANTERN');
  await shut(page);
  await go(page, hall, [70, 188]);
  await use(page, 'the locked chest');
  await page.keyboard.type('caesar');
  await page.keyboard.press('Enter');
  await expect(page.locator('.chest .foot')).toContainText('It won\u2019t turn');
  await page.getByRole('textbox', { name: 'Access key' }).fill('');
  await page.keyboard.type('ember lantern');
  await page.keyboard.press('Enter');
}
async function web(page: Page) {
  const tiles = async (...names: string[]) => { for (const n of names) await page.locator('.tiles button').getByText(n, { exact: true }).click(); };
  const send = () => press(page, 'Send four visitors through');
  await go(page, [168, 182], [48, 182], [48, 118]);
  await use(page, 'the thread reel');
  await click(page, 'request', 'nell');
  await page.locator('[data-raw]').click();
  await press(page, 'This cut a thread');
  await expect(note(page)).toContainText('An honest request-5');
  await press(page, 'Ask Silka');
  await expect(note(page)).toContainText('Silka-5');
  for (const id of ['odd', 'storm', 'note']) { await click(page, 'request', id); await page.locator('[data-raw]').click(); await press(page, 'This cut a thread'); await expect(note(page)).toContainText('+15'); }
  await shut(page);
  await reloadInside(page, 'web');
  await go(page, [168, 182], [92, 182]);
  await use(page, 'the booking desk');
  await tiles('Fen', '\'', 'OR', '\'', 'a', '\'', '=', '\'', 'a');
  await press(page, 'Find it');
  await expect(note(page)).toContainText('+20');
  await click(page, 'thread', 'board');
  await tiles('Hello', '<script>', 'ringBell()', '</script>');
  await press(page, 'Pin it up');
  await expect(note(page)).toContainText('+20');
  await click(page, 'thread', 'door');
  await tiles('silka', 'pavilion');
  await press(page, 'Knock');
  await expect(note(page)).toContainText('+20');
  await shut(page);
  await go(page, [244, 182]);
  await use(page, 'the loom');
  await click(page, 'mend', 'separate'); await send();
  await click(page, 'thread', 'board'); await click(page, 'mend', 'escape'); await send();
  await click(page, 'thread', 'door');
  for (const m of ['limit', 'same', 'second']) await click(page, 'mend', m);
  await send();
  await expect(page.locator('.terminal header')).toContainText('3/3');
  await shut(page);
  await go(page, [290, 182], [290, 118], [246, 118]);
  await use(page, 'the pass rack');
  await click(page, 'pass', 'silka-b'); await click(page, 'pass', 'fen');
  await press(page, 'End these passes');
}
async function network(page: Page) {
  const set = (what: string) => click(page, 'set', what);
  await go(page, [184, 182], ...byTheEye.slice(0, 2), [190, 118]);
  await use(page, 'the traffic scope');
  await set('Calls from:10.4.0.5');
  await press(page, 'This is the heartbeat');
  await expect(note(page)).toContainText('Steady, but honest-5');
  await press(page, 'Ask Patch');
  await expect(note(page)).toContainText('Patch-5');
  await set('Calls from:10.4.0.23'); await set('Size in bytes:small');
  await press(page, 'This is the heartbeat');
  await expect(note(page)).toContainText('+50');
  await shut(page);
  await reloadInside(page, 'network');
  await go(page, [184, 182], [146, 182], [146, 118], [40, 118]);
  await use(page, 'the name log');
  await click(page, 'lookup', 'line-b');
  await press(page, 'The heartbeat calls this name');
  await expect(note(page)).toContainText('+30');
  await shut(page);
  await go(page, [146, 118], [146, 182], [92, 182]);
  await use(page, 'the call box');
  await set('Machine:urn');
  await click(page, 'packet', 'SYN'); await click(page, 'packet', 'ACK');
  await expect(note(page)).toContainText('+40');
  await shut(page);
  await go(page, [216, 182], [216, 118], [292, 118]);
  await use(page, 'the lease board');
  await shut(page);
  await go(page, [334, 118]);
  await use(page, 'the tea urn');
  await page.locator('[data-accuse]').click();
  await click(page, 'act', 'cable');
}
async function evidence(page: Page) {
  const same = async (entry: string, mark: string) => { await click(page, 'entry', entry); await click(page, 'mark', mark); await press(page, 'These are the same moment'); };
  const bench: Spot = [90, 182];
  await go(page, [184, 182], bench);
  await use(page, 'the clock bench');
  await same('cart', 'dip');
  await expect(note(page)).toContainText('Not the same moment-5');
  await press(page, 'Ask Wren');
  await expect(note(page)).toContainText('Wren-5');
  await same('slack', 'dip');
  await click(page, 'tape', 'catalogue'); await same('dark', 'dip');
  await shut(page);
  await reloadInside(page, 'evidence');
  await go(page, [184, 182], bench);
  await use(page, 'the clock bench');
  await click(page, 'tape', 'urn'); await same('woke', 'dip');
  await expect(page.locator('.tape.set')).toHaveCount(3);
  await shut(page);
  await go(page, [266, 182]);
  await use(page, 'the memory cabinet');
  for (const [deed, pid] of [['filed', 31], ['typed', 19], ['beat', 22], ['tea', 7], ['latch', 34]] as const) { await click(page, 'deed', deed); await click(page, 'pid', pid); await press(page, 'This program did it'); await expect(note(page)).toContainText('+10'); }
  await shut(page);
  await go(page, [216, 182], [216, 118], [276, 118]);
  await use(page, 'the story board');
  for (const id of STORY) await click(page, 'card', id);
  await press(page, 'Tell the story');
  await expect(note(page)).toContainText('+60');
  await click(page, 'slot', 2);
  await press(page, 'This is where they got in');
}
async function vault(page: Page) {
  const lever = () => page.locator('.gate .lever').click();
  const hold = async (i: number) => { const e = EXCHANGES[i]!; await expect(page.locator('.message-head')).toContainText(e.title); for (const b of e.bits) if (b.bad) await click(page, 'bit', b.id); await lever(); };
  await go(page, [184, 182], [90, 182]);
  await use(page, 'the ribbon desk');
  await click(page, 'strip', 'letter'); await click(page, 'tray', 'orders');
  await expect(note(page)).toContainText('Not that tray-5');
  await press(page, 'Ask BOLT');
  await expect(note(page)).toContainText('BOLT-5');
  for (const s of STRIPS) { await click(page, 'strip', s.id); await click(page, 'tray', s.tray); await expect(note(page)).toContainText('+5'); }
  await shut(page);
  await go(page, [272, 182]);
  await use(page, 'the speaking horn');
  await click(page, 'ask', 'keeper');
  for (const p of ['page', 'note']) await click(page, 'pull', p);
  await click(page, 'ask', 'keeper');
  await expect(page.locator('.speaks p')).toContainText('The chief does');
  for (const p of STRIPS.map((s) => s.id).filter((s) => ['letter', 'system'].includes(s))) await click(page, 'pull', p);
  await press(page, 'This is LODE');
  await expect(note(page)).toContainText('+40');
  await shut(page);
  await go(page, ...byTheEye);
  await use(page, 'LODE\u2019s eye');
  await expect(page.getByRole('dialog', { name: 'The last gate' })).toBeVisible();
  for (let i = 0; i < 4; i++) { await hold(i); await expect(note(page)).toContainText('Held+10'); await lever(); }
  await shut(page);
  await reloadInside(page, 'vault');
  await go(page, [184, 182], ...byTheEye);
  await use(page, 'LODE\u2019s eye');
  for (let i = 4; i < EXCHANGES.length; i++) { await hold(i); if (i + 1 < EXCHANGES.length) { await expect(note(page)).toContainText('Held+10'); await lever(); } }
}

// --- Walking to anything on the island ---

const routes = new RouteFinder(buildCollisionMap(), WORLD_W, WORLD_H, CELL, POSTED);
/** Walk to someone or something, as a player who can see it would. Those who stroll are waited for. */
async function walkTo(page: Page, x: number, y: number, label: string) {
  routes.aim(x, y);
  await page.keyboard.down('Shift');
  let held: string[] = [];
  await expect.poll(async () => {
    const { prompt, position } = await read(page), there = prompt?.label === label && Math.hypot(position!.x - x, position!.y - y) < 70, way = routes.from(position!.x, position!.y);
    const stood = !held.length, keys = there || !way || way.distance < 10 ? [] : heading(sector(way.dx, way.dy, 16));
    for (const k of held) if (!keys.includes(k)) await page.keyboard.up(k);
    for (const k of keys) if (!held.includes(k)) await page.keyboard.down(k);
    held = keys;
    // At a run it is easy to go past. Only arriving and stopping there counts.
    return there && stood;
  }, { timeout: 75_000, intervals: [50], message: `could not reach ${label}` }).toBe(true);
  await page.keyboard.up('Shift');
}
async function meetEveryone(page: Page) {
  for (const n of [...NPCS].sort((a, b) => a.x - b.x)) {
    await walkTo(page, n.x, n.y, CAST[n.id]!.name);
    await page.keyboard.press('e');
    await expect(page.locator('.dialogue')).toContainText(CAST[n.id]!.name);
    await finishTalking(page);
    expect((await read(page)).flags).toContain(`met:${n.id}`);
  }
}
async function examineEverything(page: Page) {
  const names: Partial<Record<string, string>> = { crystal: 'the Heartstone', mailbox: 'the mailbox', runestone: 'the runestone', loom: 'the loom', boat: 'the boat' };
  for (const o of [...OBJECTS].sort((a, b) => b.x - a.x)) {
    await walkTo(page, o.x, o.y, names[o.id] ?? (o.id.startsWith('sign') ? 'the sign' : 'the terminal'));
    await page.keyboard.press('e');
    await expect(page.locator('.dialogue')).toBeVisible();
    await finishTalking(page);
    expect((await read(page)).flags).toContain(`seen:${o.id}`);
  }
}

test('the whole game, from a new save to the ending and after', async ({ page }, info) => {
  test.setTimeout(1_200_000);
  began = Date.now();
  await newPlayer(page);
  expect((await read(page)).flags).toEqual(['arrived']);
  await log(page, info, 'fresh profile, on the dock', '00-dock');
  await followCompass(page, 'Chief Brandt');
  await page.keyboard.press('e');
  await finishTalking(page);
  await log(page, info, `briefed: ${await page.locator('.mission h2').textContent()}`, '00-briefed');

  await enter(page, info, 'inbox'); await inbox(page); await closeAndLeave(page, info, 'inbox', 190, [168, 118], [168, 202]);
  await enter(page, info, 'cipher'); await cipher(page); await closeAndLeave(page, info, 'cipher', 180, [160, 202], [160, 212]);
  await enter(page, info, 'web'); await web(page); await closeAndLeave(page, info, 'web', 180, [290, 118], [290, 182], [168, 182], [168, 212]);
  await enter(page, info, 'network'); await network(page); await closeAndLeave(page, info, 'network', 185, [216, 118], [216, 182], [184, 182], [184, 212]);
  await enter(page, info, 'evidence'); await evidence(page); await closeAndLeave(page, info, 'evidence', 180, [216, 118], [216, 182], [184, 182], [184, 212]);
  await enter(page, info, 'vault'); await vault(page);

  // The ending, unhurried: every line arrives by itself.
  const end = page.getByRole('dialog', { name: 'Case 06 closed' });
  await expect(end).toContainText('180/200');
  await log(page, info, 'CASE 06 CLOSED', '06-closed');
  await press(page, 'Unlock the island');
  await mode(page, 'intro');
  await music(page, 'ending');
  for (const [i, words] of ['asked before it did anything else', 'five more doors', 'The Heartstone steadied', 'the right one', 'crossed out'].entries()) {
    await expect(page.locator('.caption')).toContainText(words, { timeout: 30_000 });
    await log(page, info, `ending: ${words}`, `07-ending-${i + 1}`);
  }
  const last = page.getByRole('dialog', { name: 'The island is safe' });
  await expect(last).toBeVisible({ timeout: 30_000 });
  await music(page, 'ending');
  for (const s of ['01 The InboxGold 190', '02 The Hidden MessageGold 180', '03 The Web TrapGold 180', '04 The NetworkGold 185', '05 The Evidence RoomGold 180', '06 The AI VaultGold 180']) await expect(last).toContainText(s);
  await log(page, info, `epilogue: ${await last.locator('.total').textContent()}`, '08-epilogue');
  await press(page, 'Explore the island');
  await reload(page);
  await expect(page.locator('.mission')).toContainText('Island secured');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // The first case again, this time without a slip or a hint. Only the better result counts.
  await chooseOnMap(page, 'inbox');
  await followCompass(page, 'The Inbox');
  await goInside(page, 'inbox');
  await expect(page.locator('.strip')).toContainText('Case closed');
  await go(page, [168, 118]);
  await use(page, 'the mail terminal');
  await press(page, 'Work the case again');
  await shut(page);
  await go(page, [48, 118], [48, 110]);
  await use(page, 'the staff directory');
  await shut(page);
  await go(page, [168, 118]);
  await use(page, 'the mail terminal');
  await log(page, info, 'working Case 01 again, perfectly');
  for (const m of MAILS) {
    await click(page, 'mail', m.id);
    for (const p of m.parts) { await page.locator(`.letter [data-part=${p.id}]`).click(); if (p.reason) await click(page, 'stamp', p.reason); }
    await press(page, m.bad ? /^Quarantine$/ : /^Deliver$/);
  }
  await shut(page);
  await go(page, [274, 114]);
  await use(page, 'the door log');
  await shut(page);
  await go(page, [168, 118]);
  await use(page, 'the mail terminal');
  await page.locator('.to-report').click();
  await click(page, 'suspect', 'gate');
  for (const a of ACTIONS) if (a.right) await click(page, 'action', a.id);
  await press(page, 'File the report');
  await expect(page.getByRole('dialog', { name: 'Case 01 closed' })).toContainText('200/200');
  await press(page, 'Take the key');
  await go(page, [168, 202]);
  await use(page, AREA_NAMES.meadow);
  await expect.poll(async () => (await read(page)).place, { timeout: 20_000 }).toBe('island');

  // Everyone has something new to say, and the last commendations can be earned after the story.
  await meetEveryone(page);
  await log(page, info, 'spoke to all eleven residents after the ending', '09-after');
  await examineEverything(page);
  await page.keyboard.press('c');
  const file = page.getByRole('dialog', { name: 'Case file' });
  await expect(file).toContainText(`${ACHIEVEMENTS.length} of ${ACHIEVEMENTS.length}`);
  await log(page, info, `case file: ${await file.locator('.total').textContent()}, every commendation earned`, '10-casefile');
});

test('a new player can explore before the first case: everyone, everything, every area, and every sealed door', async ({ page }, info) => {
  test.setTimeout(600_000);
  began = Date.now();
  await newPlayer(page);
  await meetEveryone(page);
  await log(page, info, 'met all eleven residents', '20-met');
  await examineEverything(page);
  await log(page, info, 'examined all twelve objects', '21-seen');
  for (const r of ROOMS.slice(1)) {
    await chooseOnMap(page, r.id);
    await followCompass(page, r.name);
    await page.keyboard.press('e');
    await expect(page.getByRole('dialog', { name: r.name })).toContainText('Sealed by CAVE-IN');
    await shut(page);
  }
  await log(page, info, 'all five later doors are sealed');
  await page.keyboard.press('c');
  const file = page.getByRole('dialog', { name: 'Case file' });
  for (const name of ['Reporting for duty', 'Cartographer', 'Good listener', 'Leave no stone', 'Joint patrol', 'Not amused']) await expect(file.locator('.awards .won').filter({ hasText: name })).toHaveCount(1);
  await expect(file).toContainText(`6 of ${ACHIEVEMENTS.length}`);
  await expect(page.locator('.mission')).toContainText('Case 01');
});
