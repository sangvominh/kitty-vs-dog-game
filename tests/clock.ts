import { expect, type Page } from '@playwright/test';

/** Seconds on the match clock */
export async function matchSeconds(page: Page): Promise<number> {
  const clock = await page.getByText(/^\d\d:\d\d$/).textContent();
  const [minutes, seconds] = clock!.split(':').map(Number);
  return minutes * 60 + seconds;
}

/**
 * Wait until the match has run for some seconds. Unlike waiting for one exact reading, this
 * cannot miss it on a slow computer.
 */
export async function expectPlayed(page: Page, seconds: number): Promise<void> {
  await expect.poll(() => matchSeconds(page), { timeout: 20_000 }).toBeGreaterThanOrEqual(seconds);
}
