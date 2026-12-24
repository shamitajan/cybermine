import { expect, type Page } from '@playwright/test';
import { ROOMS } from '../../src/content/rooms.ts';
import { BUILDINGS, type RoomId } from '../../src/content/world.ts';
import type { AudioReport } from '../../src/audio/sound.ts';
import { finishTalking, followCompass, go, goInside, mode, newPlayer, opened, read, resumeAt, test, use } from './helpers.ts';

const audio = (page: Page): Promise<AudioReport> => page.evaluate(() => (window as unknown as { cybermine: { audio(): AudioReport } }).cybermine.audio());
const track = (page: Page, name: string | null) => expect.poll(async () => (await audio(page)).track, { timeout: 10_000 }).toBe(name);
const heard = (page: Page) => expect.poll(async () => (await audio(page)).loudness, { timeout: 10_000 }).toBeGreaterThan(0.001);
const silent = (page: Page) => expect.poll(async () => { const a = await audio(page); return a.sounding === 0 && a.loudness < 0.0005; }, { timeout: 10_000 }).toBe(true);
/** Some machines give a browser no way to play sound, and it then waits for ever. There is nothing to measure there, so say so rather than pass. */
async function needsSpeakers(page: Page) {
  const ok = await expect.poll(async () => (await audio(page)).state, { timeout: 8000 }).toBe('running').then(() => true, () => false);
  test.skip(!ok, 'This machine gives the browser no audio output');
}
/** Note every sound asked for, and the most pieces ever heard at once. */
const listen = (page: Page) => page.evaluate(() => {
  const w = window as unknown as { most: number; heardSounds: string[]; cybermine: { audio(): AudioReport } };
  w.most = 0; w.heardSounds = [];
  let seen = w.cybermine.audio().effects;
  setInterval(() => { const a = w.cybermine.audio(); w.most = Math.max(w.most, a.sounding); if (a.effects !== seen) { w.heardSounds.push(...a.recent.slice(seen - a.effects)); seen = a.effects; } }, 4);
});
const most = (page: Page) => page.evaluate(() => (window as unknown as { most: number }).most);
const sounded = (page: Page, name: string) => expect.poll(() => page.evaluate(() => (window as unknown as { heardSounds: string[] }).heardSounds), { message: `no "${name}"`, timeout: 10_000 }).toContain(name);
const DOOR = Object.fromEntries(BUILDINGS.map((b) => [b.id, [b.x, b.y + 10]])) as unknown as Record<RoomId, [number, number]>;
const LOUD = { muted: false };

test('nothing plays until the player does something, then the title theme does', async ({ page }) => {
  await page.goto('/');
  await mode(page, 'title');
  await page.waitForTimeout(600);
  expect(await audio(page)).toMatchObject({ state: 'none', track: null, loudness: 0, wanted: 'title' });
  await page.getByRole('button', { name: 'Controls' }).click();
  await needsSpeakers(page);
  await track(page, 'title');
  await heard(page);
});

test('a new game goes from the title to the island to the Inbox and back, and never plays two pieces at once', async ({ page }) => {
  test.setTimeout(150_000);
  await page.goto('/');
  await mode(page, 'title');
  await listen(page);
  await page.getByRole('button', { name: 'New investigation' }).click();
  await needsSpeakers(page);
  await track(page, 'title');
  await page.keyboard.press('Escape');
  await mode(page, 'play');
  await track(page, 'overworld');
  await heard(page);
  await followCompass(page, 'Chief Brandt');
  await sounded(page, 'run');
  await page.keyboard.press('e');
  await sounded(page, 'talk');
  await sounded(page, 'voice');
  await finishTalking(page);
  await sounded(page, 'achievement');
  await followCompass(page, 'The Inbox');
  await goInside(page, 'inbox');
  for (const s of ['knock', 'door']) await sounded(page, s);
  await track(page, 'inbox');
  await heard(page);
  await finishTalking(page);
  await go(page, [168, 118]);
  await use(page, 'the mail terminal');
  await sounded(page, 'open');
  await page.locator('[data-mail=gate]').click();
  await page.locator('.letter [data-part=sender]').click();
  await page.locator('[data-stamp=pressure]').click();
  await sounded(page, 'wrong');
  await page.locator('[data-stamp=forged]').click();
  await sounded(page, 'stamp');
  await page.getByRole('button', { name: 'Ask Pip' }).click();
  await sounded(page, 'hint');
  await page.keyboard.press('Escape');
  await go(page, [274, 114]);
  await use(page, 'the door log');
  await sounded(page, 'evidence');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Leave the building' }).click();
  await track(page, 'overworld');
  await page.waitForTimeout(700);
  expect(await most(page)).toBe(1);
});

test('pausing stops the music and it carries on after, and the map only turns it down', async ({ page }) => {
  await resumeAt(page, 640, 620, ['briefed'], LOUD);
  await needsSpeakers(page);
  await track(page, 'overworld');
  await heard(page);
  await listen(page);
  await page.keyboard.press('Escape');
  await sounded(page, 'pause');
  await track(page, null);
  await silent(page);
  await page.keyboard.press('ArrowDown');
  await sounded(page, 'move');
  await page.keyboard.press('Escape');
  await sounded(page, 'resume');
  await track(page, 'overworld');
  await heard(page);
  await page.keyboard.press('m');
  await sounded(page, 'unfold');
  await expect.poll(async () => (await audio(page)).levels.duck).toBeLessThan(0.7);
  expect((await audio(page)).track).toBe('overworld');
  await opened(page);
  await page.locator('.pin[data-place=network]').click();
  await sounded(page, 'pin');
  await page.keyboard.press('m');
  await sounded(page, 'fold');
  await expect.poll(async () => (await audio(page)).levels.duck).toBeGreaterThan(0.95);
  expect(await most(page)).toBe(1);
});

test('the volumes can be set by keyboard and mouse, are heard, and are kept', async ({ page }) => {
  await resumeAt(page, 640, 620, ['briefed'], LOUD);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Sound' }).click();
  const sheet = page.getByRole('dialog', { name: 'Sound' }), slider = (name: string) => sheet.getByRole('slider', { name });
  await expect(slider('Master volume')).toBeFocused();
  await expect(slider('Master volume')).toHaveValue('8');
  await expect(slider('Music volume')).toHaveValue('6');
  await page.keyboard.press('ArrowLeft');
  await expect(slider('Master volume')).toHaveValue('7');
  await page.keyboard.press('ArrowDown');
  await expect(slider('Music volume')).toBeFocused();
  await expect(slider('Music volume')).toHaveValue('6');
  for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowLeft');
  await expect(slider('Music volume')).toHaveValue('0');
  const box = (await slider('Effects volume').boundingBox())!;
  await page.mouse.click(box.x + box.width - 2, box.y + box.height / 2);
  await expect(slider('Effects volume')).toHaveValue('10');
  await sheet.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByRole('dialog', { name: 'Paused' })).toBeVisible();

  await page.reload();
  await mode(page, 'title');
  await page.getByRole('button', { name: 'Sound' }).click();
  for (const [name, v] of [['Master', '7'], ['Music', '0'], ['Effects', '10']]) await expect(page.getByRole('slider', { name: `${name} volume` })).toHaveValue(v!);
  await needsSpeakers(page);
  // The music is turned right down, so nothing is left once the clicks have died away.
  await track(page, 'title');
  await expect.poll(async () => (await audio(page)).loudness).toBeLessThan(0.0005);
  await page.getByRole('slider', { name: 'Music volume' }).focus();
  for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
  await heard(page);
});

test('mute silences everything, survives a reload and starting over, and can be undone', async ({ page }) => {
  await page.goto('/');
  await mode(page, 'title');
  await page.getByRole('button', { name: 'Sound' }).click();
  await page.getByRole('button', { name: 'Mute all sound' }).click();
  await page.reload();
  await mode(page, 'title');
  await page.getByRole('button', { name: 'New investigation' }).click();
  await mode(page, 'intro');
  expect((await audio(page)).wanted).toBeNull();
  await page.keyboard.press('Escape');
  await mode(page, 'play');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Sound' }).click();
  await page.getByRole('button', { name: 'Sound is off' }).click();
  expect((await audio(page)).wanted).toBe('overworld');
  await needsSpeakers(page);
  await track(page, 'overworld');
  await heard(page);
  await page.getByRole('button', { name: 'Mute all sound' }).click();
  await silent(page);
});

for (const [i, r] of ROOMS.entries()) {
  test(`Case ${r.number} has its own music, and none of it follows the player out`, async ({ page }) => {
    await resumeAt(page, ...DOOR[r.id], ['briefed', `inside:${r.id}`, ...ROOMS.slice(0, i).map((e) => `solved:${e.id}`)], LOUD);
    await goInside(page, r.id);
    expect((await audio(page)).wanted).toBe(r.id);
    await needsSpeakers(page);
    await listen(page);
    await track(page, r.id);
    await heard(page);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Leave the building' }).click();
    await expect.poll(async () => (await read(page)).place, { timeout: 20_000 }).toBe('island');
    await track(page, 'overworld');
    await page.waitForTimeout(700);
    expect(await most(page)).toBe(1);
  });
}

test('a tab nobody is looking at goes quiet, and comes back', async ({ page }) => {
  await newPlayer(page);
  await needsSpeakers(page);
  await track(page, 'overworld');
  const hide = (hidden: boolean) => page.evaluate((h) => { Object.defineProperty(document, 'hidden', { configurable: true, value: h }); document.dispatchEvent(new Event('visibilitychange')); }, hidden);
  await hide(true);
  await expect.poll(async () => (await audio(page)).state).toBe('suspended');
  await hide(false);
  await expect.poll(async () => (await audio(page)).state).toBe('running');
  await heard(page);
});
