import { expect, type Page } from '@playwright/test';
import { ACTIONS, MAILS } from '../../src/challenges/inbox/mail.ts';
import { AREA_NAMES } from '../../src/content/world.ts';
import { finishTalking, followCompass, go, goInside, mode, newPlayer, read, resumeAt, test, use } from './helpers.ts';

const READY = ['briefed', 'ready', 'met:chief', 'met:pip', 'met:quill', 'met:silka', 'met:patch', 'met:wren', 'met:bolt'];
const DOOR = [300, 530] as const;
const AT = { terminal: [168, 118], log: [274, 114], door: [168, 202] } satisfies Record<string, [number, number]>;

async function solveMail(page: Page, id: string) {
  const m = MAILS.find((e) => e.id === id)!;
  await page.locator(`[data-mail=${id}]`).click();
  for (const p of m.parts) {
    await page.locator(`.letter [data-part=${p.id}]`).click();
    if (p.reason) { await page.locator(`[data-stamp=${p.reason}]`).click(); await expect(page.locator('.evidence')).toContainText(p.why); }
  }
  await page.getByRole('button', { name: m.bad ? 'Quarantine' : 'Deliver', exact: true }).click();
  await expect(page.locator('.outcome')).toBeVisible();
}

test('Case 01 plays from a new game to the key, and opens Case 02', async ({ page }) => {
  test.setTimeout(240_000);
  await newPlayer(page);
  await followCompass(page, 'Chief Brandt');
  await page.keyboard.press('e');
  await finishTalking(page);
  await followCompass(page, 'Case 01: The Inbox');
  // They arrive at a run, so let them come to a stop before noting where they stand.
  let outside = { x: 0, y: 0 };
  await expect.poll(async () => { const was = outside; outside = (await read(page)).position!; return Math.hypot(outside.x - was.x, outside.y - was.y); }, { intervals: [250] }).toBe(0);
  await goInside(page, 'inbox');
  await expect(page.locator('.dialogue')).toBeVisible();
  await finishTalking(page);
  await expect(page.locator('.strip')).toContainText('Case 01');
  await go(page, AT.terminal);
  await use(page, 'the mail terminal');

  // An attachment's name can be read before it is touched.
  await page.locator('[data-mail=parcel]').click();
  const [ink, paper] = await page.locator('.letter .chip.file').evaluate((e) => { const s = getComputedStyle(e); return [s.color, s.backgroundColor]; });
  expect(ink).not.toBe(paper);

  // Guessing is refused, and a wrong stamp is explained and charged for.
  await page.locator('[data-mail=gate]').click();
  await page.getByRole('button', { name: 'Quarantine', exact: true }).click();
  await expect(page.locator('.note')).toContainText('Not yet');
  await page.locator('[data-mail=archive]').click();
  await page.locator('.letter [data-part=friday]').click();
  await page.locator('[data-stamp=pressure]').click();
  await expect(page.locator('.note')).toContainText('Nothing wrong here');
  await page.getByRole('button', { name: 'Ask Pip' }).click();
  await expect(page.locator('.note')).toContainText('green cabinet');

  for (const m of MAILS) await solveMail(page, m.id);
  await page.locator('.to-report').click();
  await expect(page.locator('.report')).toContainText('Not enough to go on');
  await page.keyboard.press('Escape');
  await go(page, AT.log);
  await use(page, 'the door log');
  await expect(page.getByRole('dialog', { name: /Door log/ })).toContainText('02:44');
  await page.keyboard.press('e');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await go(page, AT.terminal);
  await use(page, 'the mail terminal');
  await page.locator('.to-report').click();
  await page.locator('[data-suspect=gate]').click();
  for (const a of ACTIONS) if (a.right) await page.locator(`[data-action=${a.id}]`).click();
  await page.getByRole('button', { name: 'File the report' }).click();

  const end = page.getByRole('dialog', { name: 'Case 01 closed' });
  await expect(end).toContainText('190/200');
  await expect(end).toContainText('Gold');
  await end.getByRole('button', { name: 'Take the key' }).click();
  await expect(page.locator('.toasts')).toContainText('Case 02 unlocked');
  expect((await read(page)).flags).toContain('solved:inbox');

  await go(page, AT.door);
  await use(page, AREA_NAMES.meadow);
  await expect.poll(async () => (await read(page)).place, { timeout: 20_000 }).toBe('island');
  await expect(page.locator('.mission')).toContainText('Case 02');
  const back = (await read(page)).position!;
  expect(Math.hypot(back.x - outside.x, back.y - outside.y)).toBeLessThan(4);
});

test('work inside a case survives leaving, quitting and reloading', async ({ page }) => {
  await resumeAt(page, ...DOOR, [...READY, 'inside:inbox']);
  await goInside(page, 'inbox');
  await go(page, AT.terminal);
  await use(page, 'the mail terminal');
  await solveMail(page, 'gate');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Save and quit to title' }).click();
  await mode(page, 'title');
  expect((await read(page)).place).toBe('island');
  await page.reload();
  await mode(page, 'title');
  await page.getByRole('button', { name: 'Continue investigation' }).click();
  await mode(page, 'play');
  await goInside(page, 'inbox');
  await expect(page.locator('.strip')).toContainText('1 of 7 sorted');
});

test('a solved case can be revisited, its evidence reread, and worked again without losing the best result', async ({ page }) => {
  const all = MAILS.map((m) => m.id), best = { score: 150, max: 200, hints: 2, mistakes: 3 };
  await resumeAt(page, ...DOOR, [...READY, 'inside:inbox', 'solved:inbox'], { results: { inbox: best }, cases: { inbox: { read: ['doorlog'], seen: [], stamps: ['gate/sender'], sorted: all, wrong: [], hints: [], named: true, done: true } } });
  await page.keyboard.press('e');
  await expect(page.getByRole('dialog', { name: 'The Inbox' })).toContainText('Best result: Silver, 150 of 200');
  await page.keyboard.press('Escape');
  await goInside(page, 'inbox');
  await go(page, AT.terminal);
  await use(page, 'the mail terminal');
  await page.locator('[data-mail=mailbox]').click();
  await page.locator('.letter [data-part=link]').click();
  await expect(page.locator('.lens')).toContainText('Missed');
  await page.getByRole('button', { name: 'Work the case again' }).click();
  await expect(page.locator('.strip')).toContainText('0 of 7 sorted');
  await page.keyboard.press('Escape');
  await page.keyboard.press('c');
  await expect(page.getByRole('dialog', { name: 'Case file' })).toContainText('Silver 150/200');
});
