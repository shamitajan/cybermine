import { expect, test, type Page } from '@playwright/test';
import type { GameState } from '../../src/core/store.ts';

type Snapshot = Pick<GameState, 'mode' | 'overlay' | 'room' | 'area' | 'prompt' | 'position'> & { flags: string[]; talking: boolean };
const read = (page: Page): Promise<Snapshot> => page.evaluate(() => {
  const s = (window as unknown as { cybermine: { getState(): GameState } }).cybermine.getState();
  return { mode: s.mode, overlay: s.overlay, room: s.room, area: s.area, prompt: s.prompt, position: s.position, flags: [...s.flags], talking: !!s.dialogue };
});
const mode = (page: Page, m: string) => expect.poll(async () => (await read(page)).mode, { timeout: 20_000 }).toBe(m);

/** Resume a saved investigation at a chosen spot. */
async function resumeAt(page: Page, x: number, y: number, flags: string[] = []) {
  await page.addInitScript(([px, py, f]) => {
    if (!sessionStorage.getItem('seeded')) localStorage.setItem('cybermine.save', JSON.stringify({ version: 1, flags: ['arrived', ...f], areas: [], position: { x: px, y: py }, muted: true }));
    sessionStorage.setItem('seeded', '1');
  }, [x, y, flags] as const);
  await page.goto('/');
  await mode(page, 'title');
  await page.getByRole('button', { name: 'Continue investigation' }).click();
  await mode(page, 'play');
  await page.waitForTimeout(500);
}
/** Hold a key until the player reaches somewhere, however fast the machine draws. */
async function walkUntil(page: Page, key: string, there: (p: { x: number; y: number }) => boolean) {
  await page.keyboard.down(key);
  await expect.poll(async () => { const p = (await read(page)).position; return !!p && there(p); }, { timeout: 45_000 }).toBe(true);
  await page.keyboard.up(key);
}
/** Hold a key until the player stops making progress, and return where they ended up. */
async function walkUntilStopped(page: Page, key: string) {
  await page.keyboard.down(key);
  let last = '', now = JSON.stringify((await read(page)).position);
  while (now !== last) { last = now; await page.waitForTimeout(3500); now = JSON.stringify((await read(page)).position); }
  await page.keyboard.up(key);
  return (await read(page)).position!;
}
async function finishTalking(page: Page) {
  for (let i = 0; i < 60 && (await read(page)).talking; i++) { await page.keyboard.press('e'); await page.waitForTimeout(40); }
  expect((await read(page)).talking).toBe(false);
}

let errors: string[];
test.beforeEach(({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
});
test.afterEach(() => expect(errors).toEqual([]));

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
  await expect(page.locator('.mission')).toContainText('0 of 6');
});

for (const [name, x, y] of [['The Inbox', 300, 530], ['The Hidden Message', 262, 272], ['The Web Trap', 400, 782], ['The Network', 1016, 294], ['The Evidence Room', 1010, 594], ['The AI Vault', 640, 216]] as const) {
  test(`${name} has a sealed door`, async ({ page }) => {
    await resumeAt(page, x, y);
    await expect(page.locator('.prompt')).toContainText(name);
    await page.keyboard.press('e');
    await expect(page.getByRole('dialog', { name })).toContainText('Sealed by CAVE-IN');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
}

test('questioning all six keepers releases the first door, and progress survives a reload', async ({ page }) => {
  const met = ['pip', 'quill', 'silka', 'patch', 'wren', 'bolt'].map((n) => `met:${n}`);
  await resumeAt(page, 690, 494, ['briefed', 'met:chief', ...met]);
  await expect(page.locator('.mission')).toContainText('Report back');
  await page.keyboard.press('e');
  await finishTalking(page);
  await expect(page.locator('.mission')).toContainText('Case 01');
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
