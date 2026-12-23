import { expect, type Page } from '@playwright/test';
import { ACTIONS, MAILS } from '../../src/challenges/inbox/mail.ts';
import { AREA_NAMES } from '../../src/content/world.ts';
import { finishTalking, goInside, mode, read, resumeAt, test, use } from './helpers.ts';

const READY = ['briefed', 'ready', 'met:chief', 'met:pip', 'met:quill', 'met:silka', 'met:patch', 'met:wren', 'met:bolt'];
const DOOR = [300, 530] as const;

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

test('Case 01 plays from the door to the key, and opens Case 02', async ({ page }) => {
  await resumeAt(page, ...DOOR, READY);
  const outside = (await read(page)).position;
  await goInside(page, 'inbox');
  await expect(page.locator('.dialogue')).toBeVisible();
  await finishTalking(page);
  await expect(page.locator('.strip')).toContainText('Case 01');
  await use(page, 'w', 'the mail terminal');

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
  await use(page, 'd', 'the door log');
  await expect(page.getByRole('dialog', { name: /Door log/ })).toContainText('02:44');
  await page.keyboard.press('e');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await use(page, 'a', 'the mail terminal');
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

  // Down to the front wall, then along it to the door.
  await page.keyboard.down('s');
  await page.waitForTimeout(4000);
  await page.keyboard.up('s');
  await use(page, 'a', AREA_NAMES.meadow);
  await expect.poll(async () => (await read(page)).place, { timeout: 20_000 }).toBe('island');
  await expect(page.locator('.mission')).toContainText('Case 02');
  const back = (await read(page)).position!;
  expect(Math.hypot(back.x - outside!.x, back.y - outside!.y)).toBeLessThan(4);
});

test('work inside a case survives leaving, quitting and reloading', async ({ page }) => {
  await resumeAt(page, ...DOOR, [...READY, 'inside:inbox']);
  await goInside(page, 'inbox');
  await use(page, 'w', 'the mail terminal');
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
  await use(page, 'w', 'the mail terminal');
  await page.locator('[data-mail=mailbox]').click();
  await page.locator('.letter [data-part=link]').click();
  await expect(page.locator('.lens')).toContainText('Missed');
  await page.getByRole('button', { name: 'Work the case again' }).click();
  await expect(page.locator('.strip')).toContainText('0 of 7 sorted');
  await page.keyboard.press('Escape');
  await page.keyboard.press('c');
  await expect(page.getByRole('dialog', { name: 'Case file' })).toContainText('Silver 150/200');
});
