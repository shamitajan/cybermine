import { expect, type Page } from '@playwright/test';
import { finishTalking, go, goInside, read, resumeAt, test, use } from './helpers.ts';

const READY = ['briefed', 'solved:inbox', 'solved:cipher', 'met:chief', 'met:silka'];
const DOOR = [400, 782] as const;
/** Standing places that keep clear of the furniture. */
const AT = { hall: [168, 182], west: [48, 182], reel: [48, 118], book: [116, 118], desk: [92, 182], loom: [244, 182], east: [290, 182], passes: [246, 118], web: [168, 118] } satisfies Record<string, [number, number]>;
const FULL = { read: ['book', 'spider'], traced: ['desk', 'door', 'board'] };
const enter = async (page: Page, state: object) => {
  await resumeAt(page, ...DOOR, [...READY, 'inside:web'], { cases: { web: state } });
  await goInside(page, 'web');
};
const tiles = async (page: Page, ...names: string[]) => { for (const n of names) await page.locator('.tiles button').getByText(n, { exact: true }).click(); };
const note = (page: Page) => page.locator('.note');

test('Case 03 plays from the door to the key', async ({ page }) => {
  test.setTimeout(240_000);
  await resumeAt(page, ...DOOR, READY);
  await expect(page.locator('.mission')).toContainText('Case 03');
  await goInside(page, 'web');
  await expect(page.locator('.dialogue')).toBeVisible();
  await finishTalking(page);

  // Read the room, then last night's requests.
  await go(page, AT.hall, AT.west, AT.reel);
  await use(page, 'the thread reel');
  await page.locator('[data-request=nell]').click();
  await expect(page.locator('.lens')).not.toContainText('O\'Hara');
  await page.locator('[data-raw]').click();
  await expect(page.locator('.lens')).toContainText('Nell O\'Hara');
  await page.getByRole('button', { name: 'This cut a thread' }).click();
  await expect(note(page)).toContainText('An honest request-5');
  for (const id of ['odd', 'storm', 'note']) {
    await page.locator(`[data-request=${id}]`).click();
    await page.locator('[data-raw]').click();
    await page.getByRole('button', { name: 'This cut a thread' }).click();
    await expect(note(page)).toContainText('That cut a thread+15');
  }
  await page.keyboard.press('Escape');
  await go(page, AT.book);
  await use(page, 'the pattern book');
  await expect(page.getByRole('dialog', { name: 'Silka\'s pattern book' })).toContainText('Marks worth knowing');
  await page.keyboard.press('Escape');
  await go(page, AT.web);
  await use(page, 'the great web');
  await finishTalking(page);

  // Repeat each trick on the practice site.
  await go(page, [140, 118], [140, 182], AT.desk);
  await use(page, 'the booking desk');
  await tiles(page, 'Fen');
  await page.getByRole('button', { name: 'Find it' }).click();
  await expect(page.locator('.reply li')).toHaveCount(1);
  await tiles(page, '\'');
  await page.getByRole('button', { name: 'Find it' }).click();
  await expect(page.locator('.reply')).toContainText('never closed');
  await tiles(page, 'OR', '\'', 'a', '\'', '=', '\'', 'a');
  await expect(page.locator('[data-field]')).toHaveText('Fen\' OR \'a\'=\'a');
  await page.getByRole('button', { name: 'Find it' }).click();
  await expect(page.locator('.reply li')).toHaveCount(5);
  await expect(note(page)).toContainText('SQL injection');
  await page.locator('[data-thread=board]').click();
  await tiles(page, 'Hello', '<script>', 'ringBell()', '</script>');
  await page.getByRole('button', { name: 'Pin it up' }).click();
  await expect(page.locator('.reply')).toContainText('She rings the bell');
  await page.locator('[data-thread=door]').click();
  await page.getByRole('button', { name: 'Knock' }).click();
  await expect(page.locator('.heard')).toContainText('No keeper of that name');
  await tiles(page, 'silka');
  await page.getByRole('button', { name: 'Knock' }).click();
  await expect(page.locator('.heard')).toContainText('Right name, wrong password');
  await tiles(page, 'pavilion');
  await page.getByRole('button', { name: 'Knock' }).click();
  await expect(note(page)).toContainText('Welcome, Silka+20');
  await page.keyboard.press('Escape');
  await expect(page.locator('.strip')).toContainText('Mend it on the loom');

  // Mend all three.
  await go(page, [92, 182], [244, 182], AT.loom);
  await use(page, 'the loom');
  const send = page.getByRole('button', { name: 'Send four visitors through' });
  await page.locator('[data-mend=quotes]').click();
  await send.click();
  await expect(page.locator('.trials .fail')).toContainText('Nell');
  await expect(note(page)).toContainText('-5');
  await page.locator('[data-mend=separate]').click();
  await send.click();
  await expect(page.locator('.trials .pass')).toHaveCount(4);
  await page.locator('[data-thread=board]').click();
  await page.locator('[data-mend=escape]').click();
  await send.click();
  await page.locator('[data-thread=door]').click();
  await page.locator('[data-mend=limit]').click();
  await send.click();
  await expect(note(page)).toContainText('Good, but not enough');
  await page.locator('[data-mend=same]').click();
  await page.locator('[data-mend=second]').click();
  await send.click();
  await expect(page.locator('.terminal header')).toContainText('3/3');
  await page.keyboard.press('Escape');
  await expect(page.locator('.strip')).toContainText('Who is still inside?');

  // Sign the intruder out.
  await go(page, AT.east, [290, 118], AT.passes);
  await use(page, 'the pass rack');
  await page.locator('[data-pass=silka-b]').click();
  await page.getByRole('button', { name: 'End these passes' }).click();
  await expect(note(page)).toContainText('Someone is still inside');
  await page.locator('[data-pass=fen]').click();
  await page.getByRole('button', { name: 'End these passes' }).click();
  const end = page.getByRole('dialog', { name: 'Case 03 closed' });
  await expect(end).toContainText('190/200');
  await end.getByRole('button', { name: 'Take the key' }).click();
  await expect(page.locator('.toasts')).toContainText('Case 04 unlocked');
  await expect(page.locator('.toasts')).toContainText('still being built');
  expect((await read(page)).flags).toContain('solved:web');

  // Out again, and the next door is honest about not being ready.
  await go(page, [290, 118], AT.east, [168, 182], [168, 212]);
  await use(page, 'Silkmarsh');
  await expect.poll(async () => (await read(page)).place, { timeout: 20_000 }).toBe('island');
  await expect(page.locator('.mission')).toContainText('Case 04');
  await expect(page.locator('.mission')).toContainText('still being built');
});

test('Case 03: work survives a reload, and hints and the keyboard work', async ({ page }) => {
  await enter(page, FULL);
  await go(page, AT.hall, AT.desk);
  await use(page, 'the booking desk');
  await page.getByRole('button', { name: 'Ask Silka' }).click();
  await expect(note(page)).toContainText('Silka-5');
  await page.locator('[data-tile=Fen]').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('e');
  await expect(page.locator('[data-field]')).toHaveText('FenSilka');
  await page.locator('[data-thread=door]').click();
  await tiles(page, 'silka', 'pavilion');
  await page.getByRole('button', { name: 'Knock' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Continue investigation' }).click();
  await expect.poll(async () => (await read(page)).mode, { timeout: 20_000 }).toBe('play');
  await goInside(page, 'web');
  await expect(page.locator('.strip')).toContainText('Mend it on the loom');
  await go(page, AT.hall, AT.loom);
  await use(page, 'the loom');
  await expect(page.locator('[data-thread=door]')).toHaveAttribute('aria-current', 'true');
  await page.locator('[data-thread=desk]').click();
  await expect(page.locator('.mending')).toContainText('not how it worked');
});

test('Case 03: a solved case can be looked over and worked again', async ({ page }) => {
  const all = ['desk', 'board', 'door'];
  await resumeAt(page, ...DOOR, [...READY, 'inside:web', 'solved:web'], { results: { web: { score: 180, max: 200, hints: 1, mistakes: 3 } }, cases: { web: { ...FULL, proved: all, mended: all, wrong: [], hints: [], done: true } } });
  await goInside(page, 'web');
  await go(page, AT.hall, AT.loom);
  await use(page, 'the loom');
  await expect(page.locator('.trials .pass')).toHaveCount(4);
  await page.getByRole('button', { name: 'Work the case again' }).click();
  await expect(page.locator('.terminal header')).toContainText('0/3');
  await page.keyboard.press('Escape');
  await page.keyboard.press('c');
  await expect(page.getByRole('dialog', { name: 'Case file' })).toContainText('Gold 180/200');
});
