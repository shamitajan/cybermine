import { expect, type Locator, type Page } from '@playwright/test';
import { opened, finishTalking, go, mode, read, resumeAt, test } from './helpers.ts';

const PORTRAIT = { width: 390, height: 664 }, LANDSCAPE = { width: 844, height: 340 };
test.use({ hasTouch: true, viewport: PORTRAIT });

const pad = '.walkpad';
/** One finger on the world, as the browser reports it. */
const finger = (page: Page, type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel', x: number, y: number) =>
  page.locator(pad).dispatchEvent(type, { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, bubbles: true });
async function slide(page: Page, dx: number, dy: number, until: (p: { x: number; y: number }) => boolean) {
  await finger(page, 'pointerdown', 150, 400);
  await finger(page, 'pointermove', 150 + dx, 400 + dy);
  await expect.poll(async () => until((await read(page)).position!), { timeout: 30_000 }).toBe(true);
  await finger(page, 'pointerup', 150 + dx, 400 + dy);
}
/** Resume as someone who picks the game up with a thumb. */
async function resumeByTouch(page: Page, x: number, y: number, flags: string[] = [], more: object = {}) {
  await resumeAt(page, x, y, flags, more);
  await page.locator('.mission').tap();
  await expect(page.locator(pad)).toBeVisible();
}
const inView = async (page: Page, l: Locator) => {
  const b = (await l.boundingBox())!, v = page.viewportSize()!;
  expect(b.x).toBeGreaterThanOrEqual(-1); expect(b.y).toBeGreaterThanOrEqual(-1);
  expect(b.x + b.width).toBeLessThanOrEqual(v.width + 1); expect(b.y + b.height).toBeLessThanOrEqual(v.height + 1);
};

test('sliding a thumb walks, further runs, and lifting it stops', async ({ page }) => {
  await resumeByTouch(page, 640, 620);
  await slide(page, 45, 0, (p) => p.x > 655);
  await slide(page, 0, 120, (p) => p.y > 650);
  await page.waitForTimeout(500);
  const at = (await read(page)).position;
  await page.waitForTimeout(700);
  expect((await read(page)).position).toEqual(at);
});

test('a conversation that opens mid-step stops the player, and taps carry it through', async ({ page }) => {
  await resumeByTouch(page, 690, 494);
  await finger(page, 'pointerdown', 150, 400);
  await finger(page, 'pointermove', 151, 400);
  await expect(page.locator('.prompt')).toContainText('Chief Brandt');
  await expect(page.locator('.prompt kbd')).toBeHidden();
  await page.locator('.prompt').tap();
  await expect(page.locator('.dialogue')).toBeVisible();
  await expect(page.locator(pad)).toHaveCount(0);
  // Anywhere on the box will do, the portrait included.
  for (let i = 0; i < 60 && (await read(page)).talking; i++) {
    const last = page.locator('.topics li:last-child button');
    if (await last.count()) await last.tap(); else await page.locator('.dialogue').tap({ position: { x: 40, y: 60 } }).catch(() => {});
    await page.waitForTimeout(40);
  }
  expect((await read(page)).talking).toBe(false);
  expect((await read(page)).flags).toContain('briefed');
  const at = (await read(page)).position;
  await page.waitForTimeout(500);
  expect((await read(page)).position).toEqual(at);
});

test('the opening is read by tapping', async ({ page }) => {
  await page.goto('/');
  await mode(page, 'title');
  await page.getByRole('button', { name: 'New investigation' }).tap();
  await expect(page.locator('.caption')).toContainText('Heartstone');
  await page.locator('.cinema').tap();
  await expect(page.locator('.caption')).toContainText('02:47', { timeout: 3000 });
  await page.getByRole('button', { name: 'Skip' }).tap();
  await mode(page, 'play');
});

test('touching shows the stick, and a key puts the keyboard hints back', async ({ page }) => {
  await resumeByTouch(page, 690, 494);
  await page.keyboard.press('Shift');
  await expect(page.locator(pad)).toHaveCount(0);
  await expect(page.locator('.prompt kbd')).toBeVisible();
});

test('sound wakes when a finger lifts, and a browser that will not play it causes no error', async ({ page }) => {
  await page.addInitScript(() => {
    const woken: string[] = [];
    Object.assign(window, { woken, AudioContext: class { state = 'suspended'; resume() { woken.push(window.event!.type); return Promise.reject(new Error('Navigated away from page')); } } });
  });
  await page.goto('/');
  await mode(page, 'title');
  await page.getByRole('button', { name: 'Controls' }).tap();
  await expect.poll(() => page.evaluate(() => (window as unknown as { woken: string[] }).woken)).toContain('pointerup');
});

for (const [name, size] of [['upright', PORTRAIT], ['on its side', LANDSCAPE]] as const) {
  test(`a phone ${name}: the title, the map and the mail terminal can all be used`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/');
    await mode(page, 'title');
    for (const l of [page.getByRole('img', { name: 'CYBERMINE' }), page.getByRole('button', { name: /Sound/ }), page.locator('.build')]) await inView(page, l);

    await resumeByTouch(page, 300, 530, ['briefed', 'met:chief']);
    const mission = (await page.locator('.mission').boundingBox())!, map = (await page.getByRole('button', { name: 'Map', exact: true }).boundingBox())!;
    expect(mission.x + mission.width).toBeLessThanOrEqual(map.x);
    await page.getByRole('button', { name: 'Map', exact: true }).tap();
    await expect.poll(async () => (await page.locator('.chart').boundingBox())!.width).toBeGreaterThan(300);
    await page.locator('.pin[data-place=network]').tap();
    expect((await read(page)).destination).toBe('network');
    await page.getByRole('button', { name: 'Fold the map' }).tap();

    await page.locator('.prompt').tap();
    await page.getByRole('button', { name: 'Begin investigation' }).tap();
    await expect.poll(async () => (await read(page)).place, { timeout: 20_000 }).toBe('inbox');
    await finishTalking(page);
    await go(page, [168, 118]);
    await expect(page.locator('.prompt')).toContainText('the mail terminal');
    await page.locator('.prompt').tap();
    await opened(page);
    await page.locator('[data-mail=gate]').tap();
    await page.locator('.letter [data-part=sender]').tap();
    // The screen takes a moment to open, and to change over from keys to touch.
    await expect.poll(async () => (await page.locator('[data-stamp=forged]').boundingBox())!.height).toBeGreaterThanOrEqual(38);
    // The message, the lens and the way out all share the screen, and every stamp can be scrolled to.
    for (const l of [page.locator('.letter h3'), page.locator('.lens h3'), page.getByRole('button', { name: 'Leave the terminal' })]) await inView(page, l);
    for (const id of ['forged', 'secret']) { const b = page.locator(`[data-stamp=${id}]`); await b.scrollIntoViewIfNeeded(); await inView(page, b); expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(36); }
    await page.locator('[data-stamp=forged]').tap();
    await expect(page.locator('.note')).toContainText('Evidence');
    await page.getByRole('button', { name: 'Leave the terminal' }).tap();
    await expect(page.locator('.terminal')).toHaveCount(0);
  });
}

test('turning the phone keeps the game running and fitted to the screen', async ({ page }) => {
  await resumeByTouch(page, 640, 620);
  for (const size of [LANDSCAPE, PORTRAIT]) {
    await page.setViewportSize(size);
    await expect.poll(() => page.locator('#world canvas').evaluate((c) => [c.clientWidth, c.clientHeight])).toEqual([size.width, size.height]);
    await inView(page, page.locator('.mission'));
    await inView(page, page.locator('.corner'));
    const x = (await read(page)).position!.x;
    await slide(page, 45, 0, (p) => p.x > x + 6);
  }
});
