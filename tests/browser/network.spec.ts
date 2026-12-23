import { expect, type Page } from '@playwright/test';
import { finishTalking, go, goInside, read, resumeAt, test, use } from './helpers.ts';

const READY = ['briefed', 'solved:inbox', 'solved:cipher', 'solved:web', 'met:chief', 'met:patch'];
const DOOR = [1016, 294] as const;
/** Standing places that keep clear of the furniture. */
const AT = { hall: [184, 182], left: [146, 182], leftUp: [146, 118], right: [216, 182], rightUp: [216, 118], names: [40, 118], scope: [190, 118], card: [250, 118], leases: [292, 118], urn: [334, 118], box: [92, 182], printer: [252, 182], mast: [318, 182] } satisfies Record<string, [number, number]>;
const set = (page: Page, what: string) => page.locator(`[data-set="${what}"]`).click();
const packet = (page: Page, p: string) => page.locator(`[data-packet=${p}]`).click();
const note = (page: Page) => page.locator('.note');

test('Case 04 plays from the door to the key', async ({ page }) => {
  test.setTimeout(240_000);
  await resumeAt(page, ...DOOR, READY);
  await expect(page.locator('.mission')).toContainText('Case 04');
  await goInside(page, 'network');
  await expect(page.locator('.dialogue')).toBeVisible();
  await finishTalking(page);

  // Learn what is normal, and that nothing can be accused on a hunch.
  await go(page, AT.hall, AT.right, AT.rightUp, AT.card);
  await use(page, 'Patch\u2019s card');
  await expect(page.getByRole('dialog', { name: 'What normal looks like' })).toContainText('Tea urn');
  await page.keyboard.press('Escape');
  await go(page, AT.leases);
  await use(page, 'the lease board');
  await expect(page.getByRole('dialog', { name: 'Address leases' })).toContainText('lights flickered');
  await page.keyboard.press('Escape');
  await go(page, AT.urn);
  await use(page, 'the tea urn');
  await page.locator('[data-accuse]').click();
  await expect(page.locator('.verdict')).toContainText('Not sure enough');
  await page.keyboard.press('Escape');

  // The scope: a crowd, then an honest rhythm, then two things at once, then the heartbeat.
  await go(page, AT.scope);
  await use(page, 'the traffic scope');
  const lock = page.getByRole('button', { name: 'This is the heartbeat' });
  await lock.click();
  await expect(note(page)).toContainText('A crowd');
  await set(page, 'Calls from:10.4.0.5');
  await lock.click();
  await expect(note(page)).toContainText('Steady, but honest-5');
  await set(page, 'Calls from:10.4.0.23');
  await lock.click();
  await expect(note(page)).toContainText('No rhythm');
  await set(page, 'Size in bytes:small');
  await expect(page.locator('[data-calls]')).toHaveText('39');
  await lock.click();
  await expect(note(page)).toContainText('That\u2019s the heartbeat+50');
  await page.keyboard.press('Escape');
  await expect(page.locator('.strip')).toContainText('Find who it calls, and how they got in');

  // The name log, then the call box.
  await go(page, AT.names);
  await use(page, 'the name log');
  await page.locator('[data-lookup=line-b]').click();
  await page.getByRole('button', { name: 'The heartbeat calls this name' }).click();
  await expect(note(page)).toContainText('That\u2019s who it calls+30');
  await page.keyboard.press('Escape');
  await go(page, AT.leftUp, AT.left, AT.box);
  await use(page, 'the call box');
  await packet(page, 'SYN');
  await expect(page.locator('.ladder .rst')).toHaveText('RST');
  await set(page, 'Machine:urn');
  await packet(page, 'ACK');
  await expect(note(page)).toContainText('We haven\u2019t met');
  await packet(page, 'SYN');
  await expect(page.locator('.ladder .in')).toHaveText('SYN-ACK');
  await packet(page, 'ACK');
  await expect(note(page)).toContainText('That\u2019s how they got in+40');
  await expect(page.locator('.machine-says')).toContainText('PASSWORD: admin');
  await page.keyboard.press('Escape');
  await expect(page.locator('.strip')).toContainText('Read the stamps');

  // The wrong machine, then the right one, then stop it properly.
  await go(page, AT.hall, AT.printer);
  await use(page, 'the ticket printer');
  await expect(page.locator('.stamp')).toHaveText('7F-22');
  await page.locator('[data-accuse]').click();
  await expect(page.locator('.verdict')).toContainText('Wrong machine (-5)');
  await page.keyboard.press('Escape');
  await go(page, AT.right, AT.rightUp, AT.urn);
  await use(page, 'the tea urn');
  await page.keyboard.press('e');
  await expect(page.locator('.verdict')).toContainText('This is the one');
  await expect(page.locator('[data-act=power]')).toBeFocused();
  await page.locator('[data-act=power]').click();
  await expect(page.locator('.verdict')).toContainText('memory goes when the power does');
  await page.locator('[data-act=cable]').click();
  const end = page.getByRole('dialog', { name: 'Case 04 closed' });
  await expect(end).toContainText('185/200');
  await end.getByRole('button', { name: 'Take the key' }).click();
  await expect(page.locator('.toasts')).toContainText('Case 05 unlocked');
  await expect(page.locator('.toasts')).toContainText('still being built');
  expect((await read(page)).flags).toContain('solved:network');

  // Out again, and the next door is honest about not being ready.
  await go(page, AT.rightUp, AT.right, [184, 182], [184, 212]);
  await use(page, 'Relay Point');
  await expect.poll(async () => (await read(page)).place, { timeout: 20_000 }).toBe('island');
  await expect(page.locator('.mission')).toContainText('Case 05');
  await expect(page.locator('.mission')).toContainText('still being built');
});

test('Case 04: work survives a reload, and a solved case can be worked again', async ({ page }) => {
  await resumeAt(page, ...DOOR, [...READY, 'inside:network', 'solved:network'], { results: { network: { score: 150, max: 200, hints: 4, mistakes: 6 } }, cases: { network: { read: ['card'], heard: true, named: true, knocked: true, caught: true, done: true, wrong: [], hints: [] } } });
  await goInside(page, 'network');
  await expect(page.locator('.strip')).toContainText('Case closed');
  await go(page, AT.hall, AT.left, AT.leftUp, AT.scope);
  await use(page, 'the traffic scope');
  await expect(page.getByRole('button', { name: 'Heartbeat locked' })).toBeDisabled();
  await page.getByRole('button', { name: 'Work the case again' }).click();
  await set(page, 'Calls from:10.4.0.23');
  await set(page, 'Size in bytes:small');
  await page.getByRole('button', { name: 'This is the heartbeat' }).click();
  await page.getByRole('button', { name: 'Ask Patch' }).click();
  await expect(note(page)).toContainText('Patch-5');
  await page.reload();
  await page.getByRole('button', { name: 'Continue investigation' }).click();
  await expect.poll(async () => (await read(page)).mode, { timeout: 20_000 }).toBe('play');
  await goInside(page, 'network');
  await expect(page.locator('.strip')).toContainText('Find who it calls, and how they got in');
  await page.keyboard.press('c');
  await expect(page.getByRole('dialog', { name: 'Case file' })).toContainText('Silver 150/200');
});
