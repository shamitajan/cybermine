import { expect, type Page } from '@playwright/test';
import { AREA_NAMES } from '../../src/content/world.ts';
import { finishTalking, goInside, read, resumeAt, test, use, walkToDoor } from './helpers.ts';

const READY = ['briefed', 'ready', 'solved:inbox', 'met:chief', 'met:pip', 'met:quill', 'met:silka', 'met:patch', 'met:wren', 'met:bolt'];
const DOOR = [262, 272] as const;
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
  // To the bench, along to the chest, up to the bust, then across to the wheel.
  await use(page, 'w', 'the bench');
  await finishTalking(page);
  await use(page, 'a', 'the locked chest');
  await finishTalking(page);
  await use(page, 'w', 'the bust');
  await finishTalking(page);
  await use(page, 'd', 'the cipher wheel');
  await expect(page.locator('.dialogue')).toContainText('tape');
  await finishTalking(page);
  await walkToDoor(page, 'd', AREA_NAMES.cipherwood);
  await use(page, 'w', 'the bench');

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
  await use(page, 'w', 'the bench');
  await page.keyboard.press('Escape');
  await use(page, 'd', 'the telescope');
  await finishTalking(page);
  await use(page, 'w', 'the tall clock');
  await expect(page.locator('.dialogue')).toContainText('stopped at exactly seven');
  await finishTalking(page);
  await use(page, 'a', 'the star chart');
  await finishTalking(page);
  expect(await page.evaluate(() => localStorage.getItem('cybermine.save'))).toContain('"slip"');
  await walkToDoor(page, 'a', AREA_NAMES.cipherwood);
  await use(page, 'w', 'the bench');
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
  await use(page, 'w', 'the bench');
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
  await use(page, 'a', 'the locked chest');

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
