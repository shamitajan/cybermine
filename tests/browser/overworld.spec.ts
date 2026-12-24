import { expect, type Locator } from '@playwright/test';
import { finishTalking, mode, read, resumeAt, test, walkUntil, walkUntilStopped } from './helpers.ts';

test('a new investigation plays the opening and lands on the dock', async ({ page }) => {
  await page.goto('/');
  await mode(page, 'title');
  await expect(page.getByRole('img', { name: 'CYBERMINE' })).toBeVisible();
  await page.getByRole('button', { name: 'New investigation' }).click();
  await mode(page, 'intro');
  await expect(page.locator('.caption')).toContainText('Heartstone');
  await page.keyboard.press('e');
  await expect(page.locator('.caption')).toContainText('02:47');
  await page.keyboard.press('Escape');
  await mode(page, 'play');
  await expect(page.locator('.mission')).toContainText('Report for duty');
});

test('WASD and arrow keys both walk, and water stops the player', async ({ page }) => {
  await resumeAt(page, 752, 896);
  await walkUntil(page, 'w', (p) => p.y < 880);
  await walkUntil(page, 'ArrowDown', (p) => p.y > 890);
  const edge = await walkUntilStopped(page, 'a');
  expect(edge.x).toBeGreaterThan(730);
  const end = await walkUntilStopped(page, 's');
  expect(end.y).toBeLessThanOrEqual(945);
});

test('the chief briefs the player and the mission moves on', async ({ page }) => {
  await resumeAt(page, 690, 494);
  await expect(page.locator('.prompt')).toContainText('Chief Brandt');
  await page.keyboard.press('e');
  await expect(page.locator('.dialogue')).toContainText('Chief Brandt');
  await finishTalking(page);
  expect((await read(page)).flags).toEqual(expect.arrayContaining(['briefed', 'met:chief']));
  await expect(page.locator('.mission')).toContainText('Case 01: The Inbox');
  await expect(page.locator('.mission')).toContainText('red roof');
});

test('one press finishes a line, and the next moves on', async ({ page }) => {
  await resumeAt(page, 690, 494);
  await expect(page.locator('.prompt')).toContainText('Chief Brandt');
  await page.keyboard.press('e');
  const words = page.locator('.dialogue .words p');
  await expect(words).toContainText('new investigator');
  await page.keyboard.press('e');
  // Long enough for a dozen letters, had the typing carried on.
  await page.waitForTimeout(250);
  await expect(page.locator('.dialogue .ghost')).toBeEmpty({ timeout: 1 });
  await page.keyboard.press('e');
  await expect(words).toContainText('Locked out of what?', { timeout: 1000 });
});

for (const [name, x, y] of [['The Hidden Message', 262, 272], ['The Web Trap', 400, 782], ['The Network', 1016, 294], ['The Evidence Room', 1010, 594], ['The AI Vault', 640, 216]] as const) {
  test(`${name} has a sealed door`, async ({ page }) => {
    await resumeAt(page, x, y);
    await expect(page.locator('.prompt')).toContainText(name);
    await page.keyboard.press('e');
    await expect(page.getByRole('dialog', { name })).toContainText('Sealed by CAVE-IN');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
}

test('an older save that had questioned the keepers still works, and progress survives a reload', async ({ page }) => {
  const met = ['pip', 'quill', 'silka', 'patch', 'wren', 'bolt'].map((n) => `met:${n}`);
  await resumeAt(page, 690, 494, ['briefed', 'met:chief', ...met]);
  await expect(page.locator('.mission')).toContainText('Case 01');
  await page.keyboard.press('e');
  await finishTalking(page);
  expect((await read(page)).flags).toContain('ready');
  await page.reload();
  await mode(page, 'title');
  await page.getByRole('button', { name: 'Continue investigation' }).click();
  await mode(page, 'play');
  await expect(page.locator('.mission')).toContainText('Case 01');
});

test('map and pause menu open, close and return to the title', async ({ page }) => {
  await resumeAt(page, 640, 580);
  await page.keyboard.press('m');
  await expect(page.getByRole('dialog', { name: 'Field map' })).toBeVisible();
  await page.keyboard.press('m');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Paused' })).toBeVisible();
  await page.getByRole('button', { name: 'Save and quit to title' }).click();
  await mode(page, 'title');
});

test('the map sets a destination, by mouse or keyboard, and the compass follows it', async ({ page }) => {
  await resumeAt(page, 640, 600, ['briefed']);
  const before = (await read(page)).position;
  await page.getByRole('button', { name: 'Map', exact: true }).click();
  const map = page.getByRole('dialog', { name: 'Field map' });
  await expect(map.locator('.pin')).toHaveCount(7);
  await expect(map.locator('.person')).toHaveCount(7);
  await expect(map.locator('.you')).toBeVisible();
  // The next case is the one place that must never be hidden.
  const next = map.locator('[data-place=inbox]'), wide = async (l: Locator) => (await l.boundingBox())!.width;
  await expect(next).toHaveCSS('clip-path', 'none');
  // The map unfolds sideways, so nothing on it has its true width until it is open.
  await map.evaluate((e) => Promise.all(e.getAnimations().map((a) => a.finished)));
  expect(await wide(next)).toBeCloseTo(await wide(map.locator('[data-place=web]')), 0);
  await expect(map.getByRole('list', { name: 'Legend' })).toContainText('Destination');
  await map.locator('[data-place=network]').click();
  await expect(map.locator('[data-place=network] .flag')).toBeVisible();
  await page.keyboard.press('m');
  await expect(map).toHaveCount(0);
  expect((await read(page)).position).toEqual(before);
  await expect(page.locator('.heading-to')).toContainText('The Network');
  await expect(page.getByRole('img', { name: /The Network is .*east/ })).toBeVisible();

  await page.keyboard.press('m');
  await expect(map.getByRole('button', { name: /The Network/ }).last()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('e');
  expect((await read(page)).destination).toBe('evidence');
  await page.reload();
  await mode(page, 'title');
  expect((await read(page)).destination).toBe('evidence');
});

test('letting go of a key while Command is down on a Mac does not leave the player walking', async ({ page }) => {
  await resumeAt(page, 640, 620);
  await page.keyboard.down('s');
  await expect.poll(async () => (await read(page)).position!.y).toBeGreaterThan(625);
  // macOS reports Command coming up, but never the other key.
  await page.keyboard.down('Meta'); await page.keyboard.up('Meta');
  await page.waitForTimeout(500);
  const at = (await read(page)).position;
  await page.waitForTimeout(700);
  expect((await read(page)).position).toEqual(at);
  await page.keyboard.up('s');
});

test('the compass needle turns with the player', async ({ page }) => {
  await resumeAt(page, 640, 620);
  for (const [key, heading] of [['d', 2], ['s', 4], ['a', 6], ['w', 0]] as const) {
    await page.keyboard.down(key);
    await expect.poll(async () => (await read(page)).nav?.heading).toBe(heading);
    await page.keyboard.up(key);
  }
  await page.keyboard.down('w'); await page.keyboard.down('d');
  await expect.poll(async () => (await read(page)).nav?.heading).toBe(1);
  await page.keyboard.up('w'); await page.keyboard.up('d');
});

test('achievements are awarded once, listed in the case file and survive a reload', async ({ page }) => {
  await resumeAt(page, 690, 494);
  await page.keyboard.press('e');
  await finishTalking(page);
  await expect(page.locator('.toast')).toContainText('Reporting for duty');
  await page.keyboard.press('c');
  const file = page.getByRole('dialog', { name: 'Case file' });
  await expect(file).toContainText('1 of');
  await expect(file.locator('.total')).toContainText('20');
  await expect(file.locator('.total')).toBeInViewport();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => file.evaluate((e) => e.scrollTop)).toBeGreaterThan(0);
  await page.reload();
  await mode(page, 'title');
  await page.getByRole('button', { name: 'Continue investigation' }).click();
  await mode(page, 'play');
  await page.keyboard.press('c');
  await expect(file).toContainText('1 of');
  await expect(page.locator('.toast')).toHaveCount(0);
});

test('pausing stops the player, and starting over erases everything only after a warning', async ({ page }) => {
  await resumeAt(page, 640, 620, ['briefed']);
  await page.keyboard.press('Escape');
  const at = (await read(page)).position;
  await page.keyboard.down('d'); await page.waitForTimeout(800); await page.keyboard.up('d');
  expect((await read(page)).position).toEqual(at);
  await page.getByRole('button', { name: 'Start over' }).click();
  await page.getByRole('button', { name: 'Keep my progress' }).click();
  expect((await read(page)).flags).toContain('briefed');
  await page.getByRole('button', { name: 'Start over' }).click();
  await page.getByRole('button', { name: 'Erase and start over' }).click();
  await mode(page, 'intro');
  expect((await read(page)).flags).toEqual([]);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('cybermine.save')!).flags)).toEqual([]);
});
