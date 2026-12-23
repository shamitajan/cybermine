import { expect, test as base, type Page } from '@playwright/test';
import { roomById } from '../../src/content/rooms.ts';
import type { RoomId } from '../../src/content/world.ts';
import type { GameState } from '../../src/core/store.ts';

/** Every browser test also fails on any error the page reports. */
export const test = base.extend<{ clean: void }>({
  clean: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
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
      expect(tries, `could not walk to ${axis} ${to}`).toBeLessThan(6);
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
/** Use whatever is in front of the player, once they can reach it. */
export async function use(page: Page, label: string) {
  await expect(page.locator('.prompt')).toContainText(label);
  await page.keyboard.press('e');
}
export async function goInside(page: Page, room: string) {
  await expect(page.locator('.prompt')).toContainText(roomById(room as RoomId).name);
  await page.keyboard.press('e');
  await page.getByRole('button', { name: /Go inside|Go back in/ }).click();
  await expect.poll(async () => (await read(page)).place, { timeout: 20_000 }).toBe(room);
  await expect.poll(async () => (await read(page)).spot, { timeout: 20_000 }).not.toBeNull();
}
