import { expect, test, type Page } from '@playwright/test';
import { expectPlayed, matchSeconds } from './clock';

/** Everything that went wrong in the page, or was fetched from another site */
function watch(page: Page): string[] {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(`error: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(`console: ${message.text()}`);
  });
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.protocol.startsWith('http') && url.hostname !== 'localhost') {
      problems.push(`other site: ${request.url()}`);
    }
  });
  return problems;
}

test('the start button is on screen as soon as the menu opens', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Bắt đầu' })).toBeInViewport({ ratio: 1 });
});

test('the start button is on screen on a very small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Bắt đầu' })).toBeInViewport({ ratio: 1 });
});

test('a match starts, pauses, resumes and goes back to the menu', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  await expectPlayed(page, 2);

  await page.getByRole('button', { name: 'Tạm dừng' }).click();
  const pausedAt = await matchSeconds(page);
  const pause = page.getByRole('dialog', { name: 'Tạm dừng' });
  await pause.getByRole('button', { name: 'Tiếp tục' }).click();
  await expect(pause).toBeHidden();
  await expectPlayed(page, pausedAt + 2);

  await page.getByRole('button', { name: 'Tạm dừng' }).click();
  await page.getByRole('button', { name: 'Về menu' }).click();
  await page.getByRole('button', { name: 'Về menu' }).click();
  await expect(page.getByRole('button', { name: 'Bắt đầu' })).toBeVisible();
  expect(problems).toEqual([]);
});

test('icons and headings use the fonts that ship with the game', async ({ page }) => {
  await page.goto('/');
  const missing = await page.evaluate(async () => {
    const fonts = ["24px 'Material Icons Round'", "700 24px 'Baloo 2 Variable'"];
    const loaded = await Promise.all(fonts.map((font) => document.fonts.load(font, 'play_arrow')));
    return fonts.filter((_, i) => loaded[i].length === 0);
  });
  expect(missing).toEqual([]);
});
