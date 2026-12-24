import { expect, test as base, type Page } from '@playwright/test';
import { roomById } from '../../src/content/rooms.ts';
import type { RoomId } from '../../src/content/world.ts';
import type { GameState } from '../../src/core/store.ts';

/** Every browser test also fails on any error the page reports, and on any file it asks for and does not get. */
export const test = base.extend<{ clean: void }>({
  clean: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
    // Reloading or closing the page abandons whatever was still on its way. That is not a missing file.
    page.on('requestfailed', (r) => { const why = r.failure()?.errorText ?? ''; if (!/abort|cancel/i.test(why)) errors.push(`${why} ${r.url()}`); });
    await use();
    expect(errors).toEqual([]);
  }, { auto: true }],
});

export type Snapshot = Pick<GameState, 'mode' | 'overlay' | 'room' | 'area' | 'prompt' | 'position' | 'destination' | 'nav' | 'place' | 'panel' | 'spot'> & { flags: string[]; talking: boolean };
export const read = (page: Page): Promise<Snapshot> => page.evaluate(() => {
  const s = (window as unknown as { cybermine: { getState(): GameState } }).cybermine.getState();
  return { mode: s.mode, overlay: s.overlay, room: s.room, area: s.area, prompt: s.prompt, position: s.position, destination: s.destination, nav: s.nav, place: s.place, panel: s.panel, spot: s.spot, flags: [...s.flags], talking: !!s.dialogue };
});
export const mode = (page: Page, m: string) => expect.poll(async () => (await read(page)).mode, { timeout: 20_000 }).toBe(m);

/** Resume a saved investigation at a chosen spot. */
export async function resumeAt(page: Page, x: number, y: number, flags: string[] = [], more: object = {}) {
  await page.addInitScript(([px, py, f, m]) => {
    if (!sessionStorage.getItem('seeded')) localStorage.setItem('cybermine.save', JSON.stringify({ version: 2, flags: ['arrived', ...f], areas: [], position: { x: px, y: py }, muted: true, ...m }));
    sessionStorage.setItem('seeded', '1');
  }, [x, y, flags, more] as const);
  await page.goto('/');
  await mode(page, 'title');
  await page.getByRole('button', { name: 'Continue investigation' }).click();
  await mode(page, 'play');
  await page.waitForTimeout(500);
}
/** Hold a key until the player reaches somewhere, however fast the machine draws. */
export async function walkUntil(page: Page, key: string, there: (p: { x: number; y: number }) => boolean) {
  await page.keyboard.down(key);
  await expect.poll(async () => { const p = (await read(page)).position; return !!p && there(p); }, { timeout: 45_000 }).toBe(true);
  await page.keyboard.up(key);
}
/** Hold a key until the player stops making progress, and return where they ended up. */
export async function walkUntilStopped(page: Page, key: string) {
  await page.keyboard.down(key);
  let last = '', now = JSON.stringify((await read(page)).position);
  while (now !== last) { last = now; await page.waitForTimeout(3500); now = JSON.stringify((await read(page)).position); }
  await page.keyboard.up(key);
  return (await read(page)).position!;
}
export async function finishTalking(page: Page) {
  for (let i = 0; i < 60 && (await read(page)).talking; i++) { await page.keyboard.press('e'); await page.waitForTimeout(40); }
  expect((await read(page)).talking).toBe(false);
}
/** Walk through a room by way of each point, correcting course, so the route is the same however fast the machine draws. */
export async function go(page: Page, ...points: [number, number][]) {
  const spot = async () => (await read(page)).spot!;
  for (const [x, y] of points) for (const [axis, to, less, more] of [['x', x, 'a', 'd'], ['y', y, 'w', 's']] as const) {
    for (let tries = 0; Math.abs((await spot())[axis] - to) > 4; tries++) {
      expect(tries, `could not walk to ${axis} ${to}`).toBeLessThan(12);
      const back = (await spot())[axis] > to, key = back ? less : more;
      await page.keyboard.down(key);
      await page.waitForFunction(([k, t, b]) => {
        const at = (window as unknown as { cybermine: { getState(): GameState } }).cybermine.getState().spot![k];
        return b ? at <= t + 3 : at >= t - 3;
      }, [axis, to, back] as const, { timeout: 30_000, polling: 'raf' });
      await page.keyboard.up(key);
      await page.waitForTimeout(120);
    }
  }
}
const KEYS = [['w'], ['w', 'd'], ['d'], ['s', 'd'], ['s'], ['s', 'a'], ['a'], ['w', 'a']];
/** From the title screen with nothing saved, as someone playing for the first time. */
export async function newPlayer(page: Page) {
  await page.goto('/');
  await mode(page, 'title');
  await page.getByRole('button', { name: 'New investigation' }).click();
  await mode(page, 'intro');
  await page.keyboard.press('Escape');
  await mode(page, 'play');
}
/** The compass has sixteen points and the keys only eight directions. Between two, a player presses both keys and slides along whatever is in the way. */
export const heading = (bearing: number): string[] => KEYS[bearing % 4 === 0 ? bearing / 2 : Math.floor(bearing / 4) * 2 + 1]!;
/** Walk the way the compass points, exactly as a player would, until the prompt offers what is being looked for. */
export async function followCompass(page: Page, label: string) {
  let held: string[] = [];
  const hold = async (keys: string[]) => {
    for (const k of held) if (!keys.includes(k)) await page.keyboard.up(k);
    for (const k of keys) if (!held.includes(k)) await page.keyboard.down(k);
    held = keys;
  };
  await page.keyboard.down('Shift');
  await expect.poll(async () => {
    const { prompt, nav, position, destination } = await read(page), there = prompt?.label.includes(label) ?? false;
    await hold(there || nav?.bearing == null ? [] : heading(nav.bearing));
    return there || { destination, position, nav };
  }, { timeout: 75_000, intervals: [50] }).toBe(true);
  await page.keyboard.up('Shift');
  await expect(page.locator('.prompt')).toContainText(label);
}
/** Use whatever is in front of the player, once they can reach it. */
export async function use(page: Page, label: string) {
  await expect(page.locator('.prompt')).toContainText(label);
  await page.keyboard.press('e');
  await opened(page);
}
/** Choose where to go on the field map, by mouse, and fold it away again. */
export async function chooseOnMap(page: Page, id: string) {
  await page.keyboard.press('m');
  await expect(page.locator('.map')).toBeVisible();
  await opened(page);
  await page.locator(`.pin[data-place=${id}]`).click();
  expect((await read(page)).destination).toBe(id);
  await page.keyboard.press('m');
}
/** Instruments and the map open with a quarter-second animation. A press and release on either side of one of its steps land on different things, so wait for it to end. */
export const opened = (page: Page) => page.waitForFunction(() => [...document.querySelectorAll('.terminal, .map')].every((e) => e.getAnimations().every((a) => a.playState === 'finished')));
/** Through the door and its introduction, by keyboard alone. The way in is always the first thing selected. */
export async function goInside(page: Page, room: string, key = 'e') {
  const name = roomById(room as RoomId).name, intro = page.getByRole('dialog', { name });
  await expect(page.locator('.prompt')).toContainText(name);
  await page.keyboard.press(key);
  await expect(intro).toBeVisible();
  await expect(intro.getByRole('button', { name: /investigation|Go back inside/ })).toBeFocused();
  await page.keyboard.press(key);
  await expect.poll(async () => (await read(page)).place, { timeout: 20_000 }).toBe(room);
  await expect.poll(async () => (await read(page)).spot, { timeout: 20_000 }).not.toBeNull();
}
