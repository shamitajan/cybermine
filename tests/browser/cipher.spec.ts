import { expect, type Page } from '@playwright/test';
import { finishTalking, go, goInside, read, resumeAt, test, use } from './helpers.ts';

const READY = ['briefed', 'ready', 'solved:inbox', 'met:chief', 'met:pip', 'met:quill', 'met:silka', 'met:patch', 'met:wren', 'met:bolt'];
const DOOR = [262, 272] as const;
/** Standing places that keep clear of the furniture. */
const AT = { hall: [160, 202], bench: [160, 172], chest: [70, 188], bust: [104, 112], wheel: [160, 114], telescope: [262, 190], clock: [274, 108], chart: [224, 102] } satisfies Record<string, [number, number]>;
const dial = async (page: Page, name: string, to: number) => {
  const at = page.locator(`[data-dial="${name}"]`), more = page.getByRole('button', { name: `${name}: more` });
  while (Number(await at.textContent()) < to) await more.click();
};
const lever = (page: Page) => page.getByRole('button', { name: 'Pull the lever' }).click();
const enter = async (page: Page, state: object) => {
  await resumeAt(page, ...DOOR, [...READY, 'inside:cipher'], { cases: { cipher: state } });
  await goInside(page, 'cipher');
};

test('Case 02: the tape is found, read on the letter wheel, and leads on', async ({ page }) => {
  await resumeAt(page, ...DOOR, READY);
  await goInside(page, 'cipher');
  await expect(page.locator('.dialogue')).toBeVisible();
  await finishTalking(page);
  await go(page, AT.bench);
  await use(page, 'the bench');
  await expect(page.locator('.dialogue')).toContainText('nothing to read');
  await finishTalking(page);
  await go(page, AT.hall, AT.chest);
  await use(page, 'the locked chest');
  await finishTalking(page);
  await go(page, [104, 188], AT.bust);
  await use(page, 'the bust');
  await finishTalking(page);
  await go(page, AT.wheel);
  await use(page, 'the cipher wheel');
  await expect(page.locator('.dialogue')).toContainText('tape');
  await finishTalking(page);
  await go(page, [104, 114], [104, 202], AT.hall, AT.bench);
  await use(page, 'the bench');

  await lever(page);
  await expect(page.locator('.note')).toContainText('Moved back 0');
  await page.getByRole('button', { name: 'Ask Quill' }).click();
  await expect(page.locator('.note')).toContainText('crown');
  await dial(page, 'Move back', 3);
  await lever(page);
  await expect(page.locator('.slip.read')).toContainText('THE WATCHER SLEEPS BENEATH THE STARS');
  await expect(page.getByRole('button', { name: 'Pull the lever' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(page.locator('.strip')).toContainText('first message is a clue');
});

test('Case 02: the slip under the star chart is read on the lamp machine', async ({ page }) => {
  await enter(page, { read: ['tape', 'bust'], solved: 1 });
  await go(page, AT.telescope);
  await use(page, 'the telescope');
  await finishTalking(page);
  await go(page, [242, 190], [242, 112], AT.clock);
  await use(page, 'the tall clock');
  await expect(page.locator('.dialogue')).toContainText('stopped at exactly seven');
  await finishTalking(page);
  await go(page, AT.chart);
  await use(page, 'the star chart');
  await finishTalking(page);
  expect(await page.evaluate(() => localStorage.getItem('cybermine.save'))).toContain('"slip"');
  await go(page, [242, 102], [242, 202], AT.hall, AT.bench);
  await use(page, 'the bench');
  await lever(page);
  await expect(page.locator('.note')).toContainText('can\u2019t read this');
  await page.getByRole('tab', { name: 'Lamp machine' }).click();
  await dial(page, 'Lamps per sign', 6);
  await dial(page, 'Lamps per letter', 8);
  await expect(page.getByRole('img', { name: /printing LOO/ })).toBeVisible();
  await lever(page);
  await expect(page.locator('.note')).toContainText('encoding, not encryption');
});

test('Case 02: both layers come off, and the access key opens the chest and Case 03', async ({ page }) => {
  await enter(page, { read: ['tape', 'bust', 'book', 'slip', 'chart', 'clock', 'card'], solved: 2 });
  await go(page, AT.bench);
  await use(page, 'the bench');
  await page.getByRole('tab', { name: 'Lamp machine' }).click();
  await dial(page, 'Lamps per sign', 6);
  await dial(page, 'Lamps per letter', 8);
  await lever(page);
  await expect(page.locator('.slip.now')).toContainText('one layer off');
  await page.getByRole('tab', { name: 'Letter wheel' }).click();
  await dial(page, 'Move back', 7);
  await lever(page);
  await expect(page.locator('.slip.read').last()).toContainText('THE KEY IS EMBER LANTERN');
  await page.keyboard.press('Escape');
  await go(page, AT.hall, AT.chest);
  await use(page, 'the locked chest');

  // Letters that are also shortcuts must reach the lock, not the game.
  const key = page.getByRole('textbox', { name: 'Access key' });
  await expect(key).toBeFocused();
  await page.keyboard.type('medal');
  await page.keyboard.press('Enter');
  await expect(page.locator('.chest .foot')).toContainText('It won\u2019t turn');
  await key.fill('');
  await page.keyboard.type('ember lantern');
  await page.keyboard.press('Enter');
  const end = page.getByRole('dialog', { name: 'Case 02 closed' });
  await expect(end).toContainText('195/200');
  await end.getByRole('button', { name: 'Take the key' }).click();
  await expect(page.locator('.toasts')).toContainText('Case 03 unlocked');
  expect((await read(page)).flags).toContain('solved:cipher');
  await expect(page.locator('.strip')).toContainText('Case closed');
});
