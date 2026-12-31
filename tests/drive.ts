import type { Page } from '@playwright/test';

/** The parts of the match that the tests reach into, as the dev server serves them */
export interface Scene {
  step(): void;
  kitty: { x: number; y: number };
  doggo: { x: number; y: number };
  waveSystem: { bossActive: boolean };
  levelUpSystem: { update(): void };
  textures: { exists(key: string): boolean };
}
declare global {
  interface Window {
    scene?: Scene;
  }
}

export const STORE = '/src/game/state/gameStore.ts';
const SCENE = '/src/game/scenes/GameScene.ts';
export const STICKS = '/src/game/touchInput.ts';

/** From now on a match only moves when a test calls scene.step(). Call it before the match starts. */
export async function takeOverMatches(page: Page): Promise<void> {
  await page.evaluate(async (path) => {
    const { GameScene } = await import(/* @vite-ignore */ path);
    GameScene.prototype.update = function (this: Scene) {
      window.scene = this;
    };
  }, SCENE);
}

export async function matchReady(page: Page): Promise<void> {
  await page.waitForFunction(() => window.scene, undefined, { timeout: 20_000 });
}

/**
 * Play as a pair that circles the arena with the rope taut and hugs now and then, picking
 * upgrades on the way. Stops when the match needs an answer, or when the boss shows up.
 */
export async function autoplay(
  page: Page,
  options: { maxSeconds: number; stopAtBoss?: boolean },
): Promise<{ seconds: number; state: string; bossActive: boolean }> {
  return page.evaluate(
    async ([storePath, sticksPath, { maxSeconds, stopAtBoss }]) => {
      const { useGameStore } = await import(/* @vite-ignore */ storePath);
      const { touchSticks } = await import(/* @vite-ignore */ sticksPath);
      const scene = window.scene!;
      const upgrades = ['damage', 'attack-speed', 'ammo', 'speed', 'tether-length'];

      let seconds = 0;
      for (let i = 0; i < 60 * maxSeconds; i++) {
        seconds = i / 60;
        const store = useGameStore.getState();
        if (store.gameState === 'level-up') {
          store.setSelectedUpgrade(upgrades[store.level % upgrades.length]);
          scene.levelUpSystem.update();
        } else if (store.gameState !== 'playing') {
          break;
        }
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
        if (stopAtBoss && scene.waveSystem.bossActive) break;
      }
      return {
        seconds,
        state: useGameStore.getState().gameState as string,
        bossActive: scene.waveSystem.bossActive,
      };
    },
    [STORE, STICKS, options] as const,
  );
}
