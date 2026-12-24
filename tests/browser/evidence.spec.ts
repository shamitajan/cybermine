import { expect, type Page } from '@playwright/test';
import { STORY } from '../../src/challenges/evidence/night.ts';
import { finishTalking, go, goInside, read, resumeAt, test, use } from './helpers.ts';

const READY = ['briefed', 'solved:inbox', 'solved:cipher', 'solved:web', 'solved:network', 'met:chief', 'met:wren'];
const DOOR = [1010, 594] as const;
/** Standing places that keep clear of the furniture. */
const AT = { hall: [184, 182], left: [146, 182], leftUp: [146, 118], right: [216, 182], rightUp: [216, 118], notebook: [98, 118], board: [276, 118], page: [334, 118], bench: [90, 182], cabinet: [266, 182] } satisfies Record<string, [number, number]>;
const click = (page: Page, what: string, v: string | number) => page.locator(`[data-${what}="${v}"]`).click();
const note = (page: Page) => page.locator('.note');
const same = async (page: Page, entry: string, mark: string) => { await click(page, 'entry', entry); await click(page, 'mark', mark); await page.getByRole('button', { name: 'These are the same moment' }).click(); };
const did = async (page: Page, deed: string, pid: number) => { await click(page, 'deed', deed); await click(page, 'pid', pid); await page.getByRole('button', { name: 'This program did it' }).click(); };

test('Case 05 plays from the door to the key', async ({ page }) => {
  test.setTimeout(240_000);
  await resumeAt(page, ...DOOR, READY);
  await expect(page.locator('.mission')).toContainText('Case 05');
  await goInside(page, 'evidence');
  await expect(page.locator('.dialogue')).toBeVisible();
  await finishTalking(page);

  // The board and the cabinet both wait for the clocks.
  await go(page, AT.hall, AT.left, AT.leftUp, AT.notebook);
  await use(page, 'Wren\u2019s notebook');
  await expect(page.getByRole('dialog', { name: 'How to set a clock' })).toContainText('Ask it what it felt');
  await page.keyboard.press('Escape');
  await go(page, AT.leftUp, AT.rightUp, AT.board);
  await use(page, 'the story board');
  await expect(page.getByRole('button', { name: 'Tell the story' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await go(page, AT.page);
  await use(page, 'the strange page');
  await expect(page.getByRole('dialog', { name: 'The page that was filed' })).toContainText('your old orders are finished');
  await page.keyboard.press('Escape');
  await go(page, AT.rightUp, AT.right, AT.cabinet);
  await use(page, 'the memory cabinet');
  await did(page, 'beat', 22);
  await expect(note(page)).toContainText('Not yet');
  await page.keyboard.press('Escape');

  // Three clocks, one of them set wrongly first.
  await go(page, AT.bench);
  await use(page, 'the clock bench');
  await same(page, 'cart', 'dip');
  await expect(note(page)).toContainText('Not the same moment-5');
  await same(page, 'slack', 'dip');
  await expect(note(page)).toContainText('It fits+20');
  await click(page, 'tape', 'catalogue');
  await same(page, 'dark', 'dip');
  await expect(note(page)).toContainText('one hour fast');
  await click(page, 'tape', 'urn');
  await same(page, 'woke', 'dip');
  await expect(page.locator('.tape.set')).toHaveCount(3);
  await page.keyboard.press('Escape');
  await expect(page.locator('.strip')).toContainText('which program did what');

  // Two programs share a name. Only one has the wrong parent.
  await go(page, AT.cabinet);
  await use(page, 'the memory cabinet');
  await did(page, 'filed', 30);
  await expect(note(page)).toContainText('the wrong family');
  await did(page, 'filed', 31);
  for (const [deed, pid] of [['typed', 19], ['beat', 22], ['tea', 7], ['latch', 34]] as const) { await did(page, deed, pid); await expect(note(page)).toContainText('That\u2019s the one+10'); }
  await page.keyboard.press('Escape');
  await expect(page.locator('.strip')).toContainText('Put the night in order');

  // Tell it wrong, mend it, then name the way in.
  await go(page, AT.right, AT.rightUp, AT.board);
  await use(page, 'the story board');
  for (const id of ['bell', 'letter', 'gate', 'silka', 'urn', 'beat', 'page', 'cart']) await click(page, 'card', id);
  await page.getByRole('button', { name: 'Tell the story' }).click();
  await expect(note(page)).toContainText('The first 3 cards hold');
  await expect(page.locator('.story .held')).toHaveCount(3);
  await click(page, 'swap', 4);
  await page.getByRole('button', { name: 'Tell the story' }).click();
  await expect(note(page)).toContainText('It holds+60');
  const way = page.getByRole('button', { name: 'This is where they got in' });
  await click(page, 'slot', 1);
  await way.click();
  await expect(note(page)).toContainText('first isn\u2019t the same as the way in');
  await click(page, 'slot', 2);
  await way.click();
  const end = page.getByRole('dialog', { name: 'Case 05 closed' });
  await expect(end).toContainText('180/200');
  await end.getByRole('button', { name: 'Take the key' }).click();
  await expect(page.locator('.toasts')).toContainText('Case 06 unlocked');
  await expect(page.locator('.toasts')).toContainText('The AI Vault is open in Vault Crag');
  expect((await read(page)).flags).toContain('solved:evidence');

  await go(page, AT.rightUp, AT.right, AT.hall, [184, 212]);
  await use(page, 'Amber Archive Grove');
  await expect.poll(async () => (await read(page)).place, { timeout: 20_000 }).toBe('island');
  await expect(page.locator('.mission')).toContainText('Case 06');
});

test('Case 05: a half-told story survives a reload, by keyboard alone, and a solved case can be worked again', async ({ page }) => {
  const work = { read: [], clocks: ['door', 'catalogue', 'urn'], tied: ['typed', 'beat', 'tea', 'filed', 'latch'], board: STORY.slice(0, 7), held: 2, wrong: [], hints: [], done: false };
  await resumeAt(page, ...DOOR, [...READY, 'inside:evidence', 'solved:evidence'], { results: { evidence: { score: 150, max: 200, hints: 2, mistakes: 8 } }, cases: { evidence: work } });
  await goInside(page, 'evidence');
  await go(page, AT.hall, AT.right, AT.rightUp, AT.board);
  await use(page, 'the story board');
  await expect(page.locator('.story .held')).toHaveCount(2);
  await expect(page.locator('[data-card=cart]')).toBeFocused();
  await page.keyboard.press('e');
  await expect(page.getByRole('button', { name: 'Tell the story' })).toBeFocused();
  await page.keyboard.press('e');
  await expect(note(page)).toContainText('It holds');
  await page.getByRole('button', { name: 'Ask Wren' }).click();
  await expect(note(page)).toContainText('Wren-5');
  await page.reload();
  await page.getByRole('button', { name: 'Continue investigation' }).click();
  await expect.poll(async () => (await read(page)).mode, { timeout: 20_000 }).toBe('play');
  await goInside(page, 'evidence');
  await expect(page.locator('.strip')).toContainText('Find the card where CAVE-IN first got in');
  await go(page, AT.hall, AT.right, AT.rightUp, AT.board);
  await use(page, 'the story board');
  await click(page, 'slot', 2);
  await page.getByRole('button', { name: 'This is where they got in' }).click();
  await page.getByRole('dialog', { name: 'Case 05 closed' }).getByRole('button').first().click();
  await use(page, 'the story board');
  await page.getByRole('button', { name: 'Work the case again' }).click();
  await expect(page.getByRole('button', { name: 'Tell the story' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(page.locator('.strip')).toContainText('Put the three clocks right');
});
