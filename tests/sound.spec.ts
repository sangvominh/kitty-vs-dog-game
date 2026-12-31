import { expect, test, type Page } from '@playwright/test';
import type { Tune } from '../src/game/audio/music';
import { expectPlayed, matchSeconds } from './clock';

declare global {
  interface Window {
    /** How loud the game is right now: the highest sample of the last moment */
    loudness?: () => number;
  }
}

const SOUNDS = '/src/game/audio/sounds.ts';
const MUSIC = '/src/game/audio/music.ts';

/** Listen in on whatever the page sends to the speakers */
async function listen(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect as (target: AudioNode) => AudioNode;
    AudioNode.prototype.connect = function (this: AudioNode, target: AudioNode) {
      if (target instanceof AudioDestinationNode) {
        const meter = new AnalyserNode(this.context, { fftSize: 32768 });
        connect.call(this, meter);
        window.loudness = () => {
          // A suspended context plays nothing, but its meter still holds the last samples
          if (this.context.state !== 'running') return 0;
          const samples = new Float32Array(meter.fftSize);
          meter.getFloatTimeDomainData(samples);
          return Math.max(...samples.map(Math.abs));
        };
      }
      return connect.call(this, target);
    } as typeof AudioNode.prototype.connect;
  });
}

const loudness = (page: Page) => page.evaluate(() => window.loudness?.() ?? 0);
const expectAudible = (page: Page) =>
  expect.poll(() => loudness(page), { timeout: 20_000 }).toBeGreaterThan(0.01);
const expectSilent = (page: Page) => expect.poll(() => loudness(page)).toBe(0);

test('sound starts with a tap and stops while the match is paused or hidden', async ({ page }) => {
  await listen(page);
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Tắt tiếng' })).toBeVisible();
  // No tap yet, so not even an audio context
  expect(await page.evaluate(() => window.loudness === undefined)).toBe(true);

  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  // Wait for the clock too: a match that is still loading cannot be paused yet
  await expectPlayed(page, 1);
  await expectAudible(page);

  await page.getByRole('button', { name: 'Tạm dừng' }).click();
  await expectSilent(page);
  await page.getByRole('button', { name: 'Tiếp tục' }).click();
  await expectAudible(page);

  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expectSilent(page);
});

test('the mute button silences the match and is remembered', async ({ page }) => {
  await listen(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  // Wait for the clock too: a match that is still loading cannot be paused yet
  await expectPlayed(page, 1);
  await expectAudible(page);

  await page.getByRole('button', { name: 'Tạm dừng' }).click();
  await page.getByRole('button', { name: 'Tắt tiếng' }).click();
  const pausedAt = await matchSeconds(page);
  await page.getByRole('button', { name: 'Tiếp tục' }).click();
  await expectPlayed(page, pausedAt + 1);
  expect(await loudness(page)).toBe(0);

  await page.reload();
  await expect(page.getByRole('button', { name: 'Bật tiếng' })).toBeVisible();
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  await expectPlayed(page, 1);
  expect(await loudness(page)).toBe(0);

  await page.getByRole('button', { name: 'Tạm dừng' }).click();
  await page.getByRole('button', { name: 'Bật tiếng' }).click();
  await page.getByRole('button', { name: 'Tiếp tục' }).click();
  await expectAudible(page);
});

test('every sound and the music can be heard, do not distort, and end', async ({ page }) => {
  await page.goto('/');
  const results = await page.evaluate(
    async ([soundsPath, musicPath]) => {
      const { SOUNDS } = await import(/* @vite-ignore */ soundsPath);
      const { TUNES } = await import(/* @vite-ignore */ musicPath);

      const render = async (name: string, seconds: number, play: (out: AudioNode) => void) => {
        const context = new OfflineAudioContext(1, seconds * 44100, 44100);
        play(context.destination);
        const samples = (await context.startRendering()).getChannelData(0);
        const peak = (part: Float32Array) => part.reduce((max, s) => Math.max(max, Math.abs(s)), 0);
        return { name, peak: peak(samples), tail: peak(samples.subarray(-4410)) };
      };

      const sounds = Object.entries(SOUNDS as Record<string, (out: AudioNode, at: number) => void>);
      return Promise.all([
        ...sounds.map(([name, play]) => render(name, 2, (out) => play(out, 0))),
        ...Object.entries(TUNES as Record<string, Tune>).map(([name, tune]) =>
          render(name, tune.steps * tune.step + 3, (out) => {
            for (let i = 0; i < tune.steps; i++) tune.playStep(out, i, i * tune.step);
          }),
        ),
      ]);
    },
    [SOUNDS, MUSIC],
  );
  console.table(results);
  for (const { name, peak, tail } of results) {
    expect(peak, `${name} is too quiet`).toBeGreaterThan(0.05);
    expect(peak, `${name} distorts`).toBeLessThan(1);
    expect(tail, `${name} never ends`).toBeLessThan(0.001);
  }
});

test('a music box plays from the envelope to the letter, and can be muted there', async ({
  page,
}) => {
  await listen(page);
  await page.goto('/');
  const link = await page.evaluate(async () => {
    const names = { kitty: 'Mai', doggo: 'Hoàng' };
    const [code, links] = ['/src/gift/giftCode.ts', '/src/gift/giftLink.ts'];
    const { emptyGift, encodeGift } = await import(/* @vite-ignore */ code);
    const { linkFor } = await import(/* @vite-ignore */ links);
    return linkFor(await encodeGift({ ...emptyGift(), names, letter: 'Thương lắm' }));
  });
  await page.goto(link);
  await page.reload();
  await page.getByRole('button', { name: 'Mở quà' }).click();
  await expect(page.getByRole('button', { name: 'Cùng chơi' })).toBeVisible();
  // Past the sound of the envelope, so this is the tune
  await page.waitForTimeout(2000);
  await expectAudible(page);
  await page.getByRole('button', { name: 'Tắt tiếng' }).click();
  await expectSilent(page);

  await page.evaluate(async () => {
    const path = '/src/gift/giftStore.ts';
    const { useGiftStore } = await import(/* @vite-ignore */ path);
    useGiftStore.setState({ progress: { stage: 4, finished: true, losses: 0 } });
  });
  await page.getByRole('button', { name: 'Đọc lại thư' }).click();
  await expect(page.getByText('Thương lắm')).toBeVisible();
  expect(await loudness(page)).toBe(0);
  await page.getByRole('button', { name: 'Bật tiếng' }).click();
  await page.waitForTimeout(1000);
  await expectAudible(page);
});
