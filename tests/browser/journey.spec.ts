import { expect, type Page } from '@playwright/test';
import { finishTalking, followCompass, go, goInside, newPlayer, read, resumeAt, test, use } from './helpers.ts';

// The first two tests start with nothing saved. Keep them that way: they are what proves a new player can get in.

async function investigateAndLeave(page: Page) {
  await expect.poll(async () => (await read(page)).place, { timeout: 20_000 }).toBe('inbox');
  await expect(page.locator('.dialogue')).toContainText('Letters cover the floor');
  await finishTalking(page);
  await expect(page.locator('.strip')).toContainText('Case 01: The Inbox');
  await go(page, [168, 118]);
  await use(page, 'the mail terminal');
  await page.locator('[data-mail=gate]').click();
  await page.locator('.letter [data-part=sender]').click();
  await expect(page.locator('.lens')).toContainText('brandt@cybermlne.example');
  await page.locator('[data-stamp=forged]').click();
  await expect(page.locator('.note')).toContainText('Evidence');
  await page.keyboard.press('Escape');
}

test('a new player finds the Inbox on the map, follows the compass there, investigates and leaves', async ({ page }) => {
  test.setTimeout(150_000);
  await newPlayer(page);
  expect((await read(page)).flags).toEqual(['arrived']);
  await page.keyboard.press('m');
  const map = page.getByRole('dialog', { name: 'Field map' }), pin = map.locator('[data-place=inbox]');
  await expect(pin).toContainText('Case 01: The Inbox');
  await expect(map.getByRole('button', { name: /01 The Inbox/ })).toContainText('Unlocked');
  await pin.click();
  await page.keyboard.press('m');
  await expect(page.locator('.heading-to')).toContainText('Case 01: The Inbox');
  await followCompass(page, 'Case 01: The Inbox');
  await expect(page.locator('.prompt')).toContainText('Enter Case 01: The Inbox');
  await page.keyboard.press('e');
  const intro = page.getByRole('dialog', { name: 'The Inbox' });
  await expect(intro).toContainText('Phishing analysis');
  await expect(intro).not.toContainText('next chapter');
  await intro.getByRole('button', { name: 'Begin investigation' }).click();
  await investigateAndLeave(page);
  await go(page, [168, 202]);
  await use(page, 'Postbell Meadow');
  await expect.poll(async () => (await read(page)).place, { timeout: 20_000 }).toBe('island');
  await expect(page.locator('.prompt')).toContainText('Enter Case 01: The Inbox');
});

test('a new player who never opens the map is led by the mission to the chief, then into the Inbox', async ({ page }) => {
  test.setTimeout(150_000);
  await newPlayer(page);
  await followCompass(page, 'Chief Brandt');
  await page.keyboard.press('e');
  await finishTalking(page);
  await expect(page.locator('.mission')).toContainText('Case 01: The Inbox');
  await expect(page.locator('.heading-to')).toContainText('Case 01: The Inbox');
  await followCompass(page, 'Case 01: The Inbox');
  await goInside(page, 'inbox', 'Space');
  await investigateAndLeave(page);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Leave the building' }).click();
  await expect.poll(async () => (await read(page)).place, { timeout: 20_000 }).toBe('island');
});

for (const key of ['e', 'Space', 'Enter']) {
  test(`${key} opens the Inbox door`, async ({ page }) => {
    await resumeAt(page, 300, 530);
    await goInside(page, 'inbox', key);
  });
}
test('stepping straight back from a door leaves its prompt up', async ({ page }) => {
  await resumeAt(page, 300, 530);
  await expect(page.locator('.prompt')).toContainText('The Inbox');
  // Both keys land between two frames, as they can on a slow computer.
  await page.evaluate(() => { for (const code of ['KeyE', 'Escape']) window.dispatchEvent(new KeyboardEvent('keydown', { code })); });
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await use(page, 'The Inbox');
  await expect(page.getByRole('dialog', { name: 'The Inbox' })).toBeVisible();
});

test('a save from before this fix, stuck outside the Inbox, can now walk in', async ({ page }) => {
  await resumeAt(page, 300, 530, ['briefed', 'met:chief', 'met:pip'], { version: 1 });
  await expect(page.locator('.mission')).toContainText('Case 01: The Inbox');
  await goInside(page, 'inbox');
});
test('a save that had already unlocked Case 01 in the first version starts it at once', async ({ page }) => {
  await resumeAt(page, 300, 530, ['briefed', 'ready', ...['chief', 'pip', 'quill', 'silka', 'patch', 'wren', 'bolt'].map((n) => `met:${n}`)], { version: 1 });
  await page.keyboard.press('e');
  await expect(page.getByRole('dialog', { name: 'The Inbox' })).toContainText('The door is open');
  await page.getByRole('button', { name: 'Begin investigation' }).click();
  await investigateAndLeave(page);
});
test('the title screen says which version and which cases can be played', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.build')).toContainText(/Cases 01 and 02 playable. Version \d{4}-\d\d-\d\d\.[0-9a-f]{7,}/);
});
