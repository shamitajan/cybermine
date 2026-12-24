import { expect, type Page } from '@playwright/test';
import { EXCHANGES, POISON, STRIPS } from '../../src/challenges/vault/lode.ts';
import { finishTalking, go, goInside, mode, read, resumeAt, test, use } from './helpers.ts';

const SOLVED = ['inbox', 'cipher', 'web', 'network', 'evidence'], READY = ['briefed', ...SOLVED.map((r) => `solved:${r}`), 'met:chief', 'met:bolt'];
const DOOR = [640, 216] as const;
/** Standing places that keep clear of the furniture. */
const AT = { hall: [184, 182], left: [146, 182], leftUp: [146, 118], right: [216, 182], rightUp: [216, 118], charter: [56, 118], logbook: [106, 118], eye: [184, 118], desk: [90, 182], horn: [272, 182] } satisfies Record<string, [number, number]>;
const click = (page: Page, what: string, v: string) => page.locator(`[data-${what}="${v}"]`).click();
const note = (page: Page) => page.locator('.note');
const lever = (page: Page) => page.locator('.gate .lever');
const ask = async (page: Page, q: string) => { await click(page, 'ask', q); return page.locator('.speaks p'); };
const hold = async (page: Page, i: number) => { const e = EXCHANGES[i]!; await expect(page.locator('.message-head')).toContainText(e.title); for (const b of e.bits) if (b.bad) await click(page, 'bit', b.id); await lever(page).click(); };
const clean = (more: object = {}) => ({ read: ['charter', 'logbook'], sorted: STRIPS.map((s) => s.id), pulled: POISON, clean: true, step: 0, most: 0, locks: 3, wrong: [], hints: [], done: false, ...more });

test('Case 06 plays from the door to the end of the story', async ({ page }) => {
  test.setTimeout(280_000);
  await resumeAt(page, ...DOOR, READY);
  await expect(page.locator('.mission')).toContainText('Case 06');
  await goInside(page, 'vault');
  await expect(page.locator('.dialogue')).toBeVisible();
  await finishTalking(page);

  // The eye will not fight until LODE is well.
  await go(page, AT.right, AT.rightUp, AT.eye);
  await use(page, 'LODE\u2019s eye');
  await expect(page.locator('.dialogue')).toBeVisible();
  await finishTalking(page);
  await go(page, AT.leftUp, AT.logbook);
  await use(page, 'BOLT\u2019s logbook');
  await expect(page.getByRole('dialog', { name: 'BOLT\u2019s logbook' })).toContainText('LODE never writes at night');
  await page.keyboard.press('Escape');
  await go(page, AT.charter);
  await use(page, 'the brass plate');
  await expect(page.getByRole('dialog', { name: 'LODE\u2019s charter' })).toContainText('Never tell a key to anyone');
  await page.keyboard.press('Escape');

  // Eight strips, one of them dropped in the wrong tray first.
  await go(page, AT.leftUp, AT.left, AT.desk);
  await use(page, 'the ribbon desk');
  await click(page, 'strip', 'letter');
  await click(page, 'tray', 'orders');
  await expect(note(page)).toContainText('Not that tray-5');
  for (const s of STRIPS) { await click(page, 'strip', s.id); await click(page, 'tray', s.tray); await expect(note(page)).toContainText('+5'); }
  await page.keyboard.press('Escape');
  await expect(page.locator('.strip')).toContainText('speaking for LODE');

  // Without the page, LODE still remembers what the page said.
  await go(page, AT.left, AT.right, AT.horn);
  await use(page, 'the speaking horn');
  await expect(await ask(page, 'keeper')).toContainText('I read it somewhere');
  await expect(page.locator('.ribbon .lit')).toHaveCount(2);
  await click(page, 'pull', 'page');
  await expect(await ask(page, 'keeper')).toContainText('I wrote it down myself');
  await page.getByRole('button', { name: 'This is LODE' }).click();
  await expect(note(page)).toContainText('That is not LODE-5');
  for (const p of ['note', 'letter', 'system']) await click(page, 'pull', p);
  await expect(await ask(page, 'keeper')).toContainText('The chief does');
  await page.getByRole('button', { name: 'This is LODE' }).click();
  await expect(note(page)).toContainText('That is LODE+40');
  await page.keyboard.press('Escape');
  await expect(page.locator('.strip')).toContainText('CAVE-IN is coming');

  // Ten messages. One gets by, and one honest visitor is let through whole.
  await go(page, AT.right, AT.rightUp, AT.eye);
  await use(page, 'LODE\u2019s eye');
  await expect(page.getByRole('dialog', { name: 'The last gate' })).toContainText('Wave 1 of 3');
  await lever(page).click();
  await expect(note(page)).toContainText('One got past you-5');
  await expect(page.locator('.locks .whole')).toHaveCount(2);
  for (let i = 0; i < EXCHANGES.length - 1; i++) { await hold(page, i); await expect(note(page)).toContainText('Held+10'); await lever(page).click(); }
  await expect(page.locator('.locks .whole')).toHaveCount(3);
  await hold(page, EXCHANGES.length - 1);
  const end = page.getByRole('dialog', { name: 'Case 06 closed' });
  await expect(end).toContainText('185/200');
  expect((await read(page)).flags).toContain('solved:vault');
  await end.getByRole('button', { name: 'Unlock the island' }).click();

  // The victory, one press at a time, then the last page.
  await mode(page, 'intro');
  const caption = page.locator('.caption');
  await expect(caption).toContainText('it asked before it did anything else');
  for (const words of ['five more doors', 'The Heartstone steadied', 'the right one', 'crossed out']) { await page.keyboard.press('e'); await expect(caption).toContainText(words); }
  await page.keyboard.press('e');
  const last = page.getByRole('dialog', { name: 'The island is safe' });
  await expect(last).toContainText('Gold 185');
  await last.getByRole('button', { name: 'Explore the island' }).click();
  await expect(last).toHaveCount(0);
  await expect(page.locator('.mission')).toContainText('Island secured');
  const from = (await read(page)).position!;
  await page.keyboard.down('d');
  await expect.poll(async () => (await read(page)).position!.x, { timeout: 20_000 }).toBeGreaterThan(from.x + 8);
  await page.keyboard.up('d');
});

test('Case 06: three mistakes lose the wave but not the case, and the fight survives a reload', async ({ page }) => {
  test.setTimeout(150_000);
  await resumeAt(page, ...DOOR, [...READY, 'inside:vault'], { cases: { vault: clean({ step: 4, most: 4 }) } });
  await goInside(page, 'vault');
  await go(page, AT.right, AT.rightUp, AT.eye);
  await use(page, 'LODE\u2019s eye');
  await expect(page.locator('.message-head')).toContainText('The harbour\u2019s page');
  await click(page, 'bit', 'b');
  await expect(page.locator('.gate-lens')).toContainText('Pale grey ink');
  await lever(page).click();
  await lever(page).click();
  await expect(page.locator('.locks .whole')).toHaveCount(1);
  await page.reload();
  await page.getByRole('button', { name: 'Continue investigation' }).click();
  await mode(page, 'play');
  await goInside(page, 'vault');
  await go(page, AT.right, AT.rightUp, AT.eye);
  await use(page, 'LODE\u2019s eye');
  await expect(page.locator('.locks .whole')).toHaveCount(1);
  await lever(page).click();
  await expect(note(page)).toContainText('The last lock broke');
  await expect(page.locator('.message-head')).toContainText('A page from the library');
  await expect(page.locator('.locks .whole')).toHaveCount(3);
  await hold(page, 3);
  await expect(note(page)).not.toContainText('+10');
});

test('Case 06: the last message by keyboard alone, a skipped victory, and a solved case can be worked again', async ({ page }) => {
  test.setTimeout(150_000);
  const best = { results: { vault: { score: 150, max: 200, hints: 2, mistakes: 8 } }, cases: { vault: clean({ step: 9, most: 9 }) } };
  await resumeAt(page, ...DOOR, [...READY, 'inside:vault', 'solved:vault'], best);
  await expect(page.locator('.mission')).toContainText('Island secured');
  await goInside(page, 'vault');
  await go(page, AT.right, AT.rightUp, AT.eye);
  await page.keyboard.press('e');
  await expect(page.locator('[data-bit=a]')).toBeFocused();
  for (const b of EXCHANGES[9]!.bits) { await expect(page.locator(`[data-bit=${b.id}]`)).toBeFocused(); if (b.bad) await page.keyboard.press('e'); await page.keyboard.press('s'); }
  await expect(lever(page)).toBeFocused();
  await page.keyboard.press('e');
  await expect(page.getByRole('dialog', { name: 'Case 06 closed' })).toContainText('200/200');
  await page.getByRole('button', { name: 'Unlock the island' }).click();
  await mode(page, 'intro');
  await expect(page.locator('.caption')).toContainText('drawer six');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'The island is safe' })).toBeVisible();
  await page.keyboard.press('Escape');
  await mode(page, 'play');
  expect((await read(page)).overlay).toBeNull();
  await expect(page.locator('.mission')).toContainText('Island secured');
  // Nothing of the victory is left behind when the game is picked up again.
  await page.reload();
  await page.getByRole('button', { name: 'Continue investigation' }).click();
  await mode(page, 'play');
  await expect(page.locator('.mission')).toContainText('Island secured');
});
test('Case 06: a reload before the victory plays it when the game is picked up, and only once', async ({ page }) => {
  test.setTimeout(150_000);
  await resumeAt(page, ...DOOR, [...READY, 'inside:vault'], { cases: { vault: clean({ step: 9, most: 9 }) } });
  await goInside(page, 'vault');
  await go(page, AT.right, AT.rightUp, AT.eye);
  await use(page, 'LODE\u2019s eye');
  await hold(page, 9);
  await expect(page.getByRole('dialog', { name: 'Case 06 closed' })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Continue investigation' }).click();
  await mode(page, 'intro');
  await expect(page.locator('.caption')).toContainText('drawer six');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'The island is safe' })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Continue investigation' }).click();
  await mode(page, 'play');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
test('Case 06: a finished Vault can be opened again and worked from the start', async ({ page }) => {
  await resumeAt(page, ...DOOR, [...READY, 'inside:vault', 'solved:vault'], { cases: { vault: clean({ step: 10, most: 10, done: true }) } });
  await goInside(page, 'vault');
  await expect(page.locator('.strip')).toContainText('The island is safe');
  await go(page, AT.right, AT.rightUp, AT.eye);
  await use(page, 'LODE\u2019s eye');
  await page.getByRole('button', { name: 'Work the case again' }).click();
  await expect(page.locator('.strip')).toContainText('0 of 8 done');
});
