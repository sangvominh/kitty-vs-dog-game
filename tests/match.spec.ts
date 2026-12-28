import { expect, test, type Page } from '@playwright/test';

/** The parts of the game that these tests reach into, as the dev server serves them */
interface Scene {
  step(): void;
  kitty: { x: number; y: number };
  doggo: { x: number; y: number };
  waveSystem: { bossActive: boolean };
}
declare global {
  interface Window {
    scene?: Scene;
  }
}

const STORE = '/src/game/state/gameStore.ts';
const SCENE = '/src/game/scenes/GameScene.ts';
const STICKS = '/src/game/touchInput.ts';
const AUDIO = '/src/game/audio/gameAudio.ts';

/** Start a match that only moves when a test calls scene.step() */
async function startMatch(page: Page): Promise<void> {
  await page.goto('/');
  await page.evaluate(async (path) => {
    const { GameScene } = await import(/* @vite-ignore */ path);
    GameScene.prototype.update = function (this: Scene) {
      window.scene = this;
    };
  }, SCENE);
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  await page.waitForFunction(() => window.scene, undefined, { timeout: 20_000 });
}

test('a pair that keeps moving levels up and meets the first boss on time', async ({ page }) => {
  await startMatch(page);
  const result = await page.evaluate(
    async ([storePath, sticksPath, audioPath]) => {
      const { useGameStore } = await import(/* @vite-ignore */ storePath);
      const { touchSticks } = await import(/* @vite-ignore */ sticksPath);
      const { lastPlayed } = await import(/* @vite-ignore */ audioPath);
      const scene = window.scene!;
      const upgrades = ['damage', 'attack-speed', 'ammo', 'speed', 'tether-length'];
      const { levelUpSystem } = scene as unknown as { levelUpSystem: { update(): void } };

      let bossAt = 0;
      let seconds = 0;
      // Bình Thường: five waves of 40 s, so the boss is due at 2:40
      for (let i = 0; i < 60 * 170 && !bossAt; i++) {
        seconds = i / 60;
        const store = useGameStore.getState();
        if (store.gameState === 'level-up') {
          store.setSelectedUpgrade(upgrades[store.level % upgrades.length]);
          levelUpSystem.update();
        }
        if (store.gameState === 'game-over') break;
        // Circle the arena on opposite sides of the rope, and hug now and then
        const angle = seconds * 0.8;
        const spread = seconds % 8 < 6 ? 110 : 0;
        const centre = { x: 640 + Math.cos(angle / 2) * 250, y: 360 + Math.sin(angle / 2) * 130 };
        for (const [id, side] of [
          ['kitty', 1],
          ['doggo', -1],
        ] as const) {
          const dx = centre.x + Math.cos(angle) * spread * side - scene[id].x;
          const dy = centre.y + Math.sin(angle) * spread * side - scene[id].y;
          const far = Math.max(20, Math.hypot(dx, dy));
          Object.assign(touchSticks[id], { x: dx / far, y: dy / far });
        }
        scene.step();
        if (scene.waveSystem.bossActive) bossAt = seconds;
      }
      const { level, health, coins, gameState } = useGameStore.getState();
      const { kitty, doggo } = scene;
      const positions = [kitty.x, kitty.y, doggo.x, doggo.y];
      const finite = positions.every(Number.isFinite);
      const sounds: string[] = [...lastPlayed.keys()];
      return { bossAt, level, health, coins, gameState, finite, sounds };
    },
    [STORE, STICKS, AUDIO],
  );
  console.log(result);
  expect(result.finite).toBe(true);
  expect(result.bossAt).toBeGreaterThan(159);
  expect(result.bossAt).toBeLessThan(161);
  expect(result.level).toBeGreaterThan(1);
  expect(result.sounds).toEqual(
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
  await startMatch(page);
  const level = () =>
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
  expect(await level()).toBeNull();
  await page.waitForTimeout(700);
  await page.getByRole('button', { name: /Sát thương/ }).click();
  expect(await level()).toBe('damage');
});
