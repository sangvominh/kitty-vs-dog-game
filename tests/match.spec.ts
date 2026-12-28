import { expect, test } from '@playwright/test';
import { autoplay, matchReady, STORE, takeOverMatches } from './drive';

const AUDIO = '/src/game/audio/gameAudio.ts';

test('a pair that keeps moving levels up and meets the first boss on time', async ({ page }) => {
  await page.goto('/');
  await takeOverMatches(page);
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  await matchReady(page);

  // Bình Thường: waves of 40 s, and the boss comes with the fifth
  const { seconds, bossActive } = await autoplay(page, { maxSeconds: 170, stopAtBoss: true });
  expect(bossActive).toBe(true);
  expect(seconds).toBeGreaterThan(159);
  expect(seconds).toBeLessThan(161);

  const pair = await page.evaluate(
    async ([path, audioPath]) => {
      const { useGameStore } = await import(/* @vite-ignore */ path);
      const { lastPlayed } = await import(/* @vite-ignore */ audioPath);
      const { kitty, doggo } = window.scene!;
      return {
        level: useGameStore.getState().level,
        sounds: [...lastPlayed.keys()] as string[],
        onScreen: [kitty.x, kitty.y, doggo.x, doggo.y].every((n) => n > 0 && n < 1280),
      };
    },
    [STORE, AUDIO] as const,
  );
  expect(pair.level).toBeGreaterThan(1);
  expect(pair.onScreen).toBe(true);
  expect(pair.sounds).toEqual(
    expect.arrayContaining(['shoot', 'swing', 'ropeHit', 'hug', 'coin', 'hurt', 'levelUp', 'boss']),
  );
});

test('the menu shows a record as soon as it is set', async ({ page }) => {
  await page.goto('/');
  const endAtWave = (wave: number) =>
    page.evaluate(
      async ([storePath, reached]) => {
        const { useGameStore } = await import(/* @vite-ignore */ storePath as string);
        useGameStore.getState().setWaveNumber(reached);
        useGameStore.getState().setHealth(0);
      },
      [STORE, wave] as const,
    );
  for (const wave of [3, 7]) {
    // A saved record from an earlier visit is where the menu used to stay out of date
    await page.reload();
    await page.getByRole('button', { name: 'Bắt đầu' }).click();
    await expect(page.getByText('00:01')).toBeVisible({ timeout: 20_000 });
    await endAtWave(wave);
    await expect(page.getByText('Kỷ lục mới')).toBeVisible();
    await page.getByRole('button', { name: 'Về menu' }).click();
    await expect(page.getByText(`kỷ lục: đợt ${wave}`)).toBeVisible();
  }
});

test('a thumb still on the sticks does not pick an upgrade by accident', async ({ page }) => {
  await page.goto('/');
  await takeOverMatches(page);
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  await matchReady(page);
  const picked = () =>
    page.evaluate(async (path) => {
      const { useGameStore } = await import(/* @vite-ignore */ path);
      return useGameStore.getState().selectedUpgrade;
    }, STORE);
  // Tap within the same task as the overlay appearing, then again once players can have read it
  await page.evaluate(async (path) => {
    const { useGameStore } = await import(/* @vite-ignore */ path);
    const tapped = new Promise<void>((resolve) => {
      new MutationObserver((_, observer) => {
        const card = [...document.querySelectorAll('button')].find((b) =>
          b.textContent?.includes('Sát thương'),
        );
        if (!card) return;
        observer.disconnect();
        requestAnimationFrame(() => {
          card.click();
          resolve();
        });
      }).observe(document.body, { childList: true, subtree: true });
    });
    useGameStore.getState().setGameState('level-up');
    await tapped;
  }, STORE);
  expect(await picked()).toBeNull();
  await page.waitForTimeout(700);
  await page.getByRole('button', { name: /Sát thương/ }).click();
  expect(await picked()).toBe('damage');
});
