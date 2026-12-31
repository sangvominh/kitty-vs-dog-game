import { expect, test, type Page } from '@playwright/test';
import { autoplay, matchReady, STICKS, STORE, takeOverMatches } from './drive';

// Whole matches are simulated here, which takes a while without a graphics card
test.setTimeout(150_000);

const LETTER = 'Cảm ơn vì đã luôn ở đây.\nMình cùng đi tiếp nhé!';

async function makeGift(page: Page): Promise<string> {
  await page.goto('/');
  await page.getByRole('button', { name: 'Tạo quà' }).click();
  await page.getByLabel('Tên của Kitty').fill('Người gửi');
  await page.getByLabel('Tên của Doggo').fill('Người nhận');
  // Any picture will do as a photo; this one is a screenshot of the game
  await page.locator('input[data-player=kitty]').setInputFiles('docs/menu.jpg');
  await page.getByLabel('Phóng to').fill('2');
  await page.getByRole('button', { name: 'Dùng ảnh này' }).click();
  await page.getByText('Hoa Anh Đào').click();
  // Focusing the hidden radio button must not scroll the whole page away
  await expect(page.getByRole('heading', { name: 'Tạo quà' })).toBeInViewport();
  await page.getByText('Năm mới', { exact: true }).click();
  await page.getByLabel('Trùm cuối tên gì?').fill('Khoảng Cách');
  await page.getByLabel('Chặng 1').fill('Lời thứ nhất');
  await page.getByLabel('Chặng 3').fill('Lời thứ ba');
  await page.getByLabel('Lá thư cuối').fill(LETTER);
  await page.getByRole('button', { name: 'Gửi quà' }).click();
  return page.getByLabel('Link món quà').inputValue();
}

async function openEnvelope(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Mở quà' }).click();
  await expect(page.getByRole('button', { name: 'Cùng chơi' })).toBeVisible();
}

/** A phone that has never seen the game */
async function openElsewhere(page: Page, link: string): Promise<Page> {
  const context = await page.context().browser()!.newContext(test.info().project.use);
  const receiver = await context.newPage();
  await receiver.goto(link);
  return receiver;
}

test('a gift travels in its link, and is played stage by stage up to the letter', async ({
  page,
}) => {
  const link = await makeGift(page);
  console.log(`link with one photo: ${link.length} characters`);

  const receiver = await openElsewhere(page, link);
  await expect(receiver.getByRole('heading', { level: 1 })).toHaveText(
    /^Chúc mừng năm mới!\s*Người gửi gửi Người nhận một món quà$/,
  );
  await openEnvelope(receiver);
  await expect(receiver.locator('img[src^="data:image/jpeg"]')).toHaveCount(1);
  await expect(receiver.getByText(LETTER)).toHaveCount(0);

  await takeOverMatches(receiver);
  await receiver.getByRole('button', { name: 'Cùng chơi' }).click();
  await matchReady(receiver);
  // The sender picked the scenery; this device has its own default
  expect(await receiver.evaluate(() => window.scene!.textures.exists('__bg_sakura'))).toBe(true);

  // The first match teaches the controls, by name, and stops once the pair has done it all
  await expect(receiver.getByText('để Người gửi đi')).toBeVisible();
  expect((await autoplay(receiver, { maxSeconds: 60 })).state).toBe('gift-note');
  await expect(receiver.getByText('Lời thứ nhất')).toBeVisible();
  await receiver.waitForTimeout(700);
  await receiver.getByRole('button', { name: 'Đi tiếp' }).click();

  // Lose in stage 2: the pair carries on from there, with more health
  await receiver.evaluate(async (path) => {
    const { useGameStore } = await import(/* @vite-ignore */ path);
    useGameStore.getState().setHealth(0);
    window.scene!.step();
    window.scene = undefined;
  }, STORE);
  await receiver.waitForTimeout(700);
  await receiver.getByRole('button', { name: 'Chơi tiếp chặng 2' }).click();
  await matchReady(receiver);
  await expect(receiver.getByText('Chặng 2/4')).toBeVisible();
  await expect(receiver.getByText('để Người gửi đi')).toHaveCount(0);
  await expect(receiver.getByRole('progressbar', { name: 'Máu' })).toHaveAttribute(
    'aria-valuemax',
    '300',
  );

  expect((await autoplay(receiver, { maxSeconds: 60 })).state).toBe('gift-note');
  await expect(receiver.getByText('Qua chặng 2!')).toBeVisible();
  await receiver.waitForTimeout(700);
  await receiver.getByRole('button', { name: 'Đi tiếp' }).click();

  expect((await autoplay(receiver, { maxSeconds: 60 })).state).toBe('gift-note');
  await expect(receiver.getByText('Lời thứ ba')).toBeVisible();
  await receiver.waitForTimeout(700);
  await receiver.getByRole('button', { name: 'Đi tiếp' }).click();

  const boss = await autoplay(receiver, { maxSeconds: 240 });
  console.log(`boss beaten in ${boss.seconds.toFixed(0)} s`);
  expect(boss.state).toBe('gift-letter');
  await expect(receiver.getByText('Hai bạn làm được rồi!')).toBeVisible();
  await expect(receiver.getByText('Mình cùng đi tiếp nhé!')).toBeVisible();

  // The letter can be read again without playing
  await receiver.reload();
  await receiver.getByRole('button', { name: 'Đọc lại thư' }).click();
  await expect(receiver.getByText('Mình cùng đi tiếp nhé!')).toBeVisible();

  // And kept as a picture
  await receiver.getByRole('button', { name: 'Lưu thư thành ảnh' }).click();
  const picture = receiver.getByRole('img', { name: 'Lá thư dưới dạng ảnh' });
  await expect(picture).toHaveJSProperty('naturalWidth', 1080);
});

test('losing to the boss brings the pair back to the boss', async ({ page }) => {
  const receiver = await openElsewhere(page, await makeGift(page));
  await expect(receiver.getByRole('button', { name: 'Mở quà' })).toBeVisible();
  await takeOverMatches(receiver);
  await receiver.evaluate(async () => {
    const path = '/src/gift/giftStore.ts';
    const { useGiftStore } = await import(/* @vite-ignore */ path);
    useGiftStore.getState().reachStage(4);
  });
  await receiver.getByRole('button', { name: 'Cùng chơi' }).click();
  await matchReady(receiver);
  await expect(receiver.getByText('Hạ Khoảng Cách!')).toBeVisible();
  expect((await autoplay(receiver, { maxSeconds: 5, stopAtBoss: true })).bossActive).toBe(true);
  // With no levels gained in earlier stages, the boss must still be beatable
  expect((await autoplay(receiver, { maxSeconds: 400 })).state).toBe('gift-letter');
});

test('a link that was cut short says so, and a file opens instead', async ({ page }) => {
  const link = await makeGift(page);
  const receiver = await openElsewhere(page, link.slice(0, -40));
  await expect(receiver.getByRole('alert')).toContainText('Link bị thiếu một đoạn');

  await receiver.locator('input[type=file]').setInputFiles({
    name: 'khac.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('không có quà'),
  });
  await expect(receiver.getByRole('alert')).toContainText('không chứa món quà nào');

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Gửi bằng tệp' }).click();
  await receiver.locator('input[type=file]').setInputFiles(await (await download).path());
  await expect(receiver.getByRole('button', { name: 'Mở quà' })).toBeVisible();
});

test('a browser too old to unpack a gift says so', async ({ page }) => {
  const link = await makeGift(page);
  await page.addInitScript(() => Reflect.deleteProperty(window, 'DecompressionStream'));
  await page.goto('about:blank');
  await page.goto(link);
  await expect(page.getByRole('alert')).toContainText('cũ quá');
});

test('two fingers zoom the photo', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Tạo quà' }).click();
  await page.locator('input[data-player=kitty]').setInputFiles('docs/menu.jpg');
  const box = (await page.getByLabel('Ảnh đang canh').boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const fingers = (apart: number) => [
    { x: x - apart, y, id: 1 },
    { x: x + apart, y, id: 2 },
  ];
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: fingers(30) });
  for (const apart of [40, 50, 60]) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: fingers(apart) });
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const zoom = Number(await page.getByLabel('Phóng to').inputValue());
  expect(zoom).toBeGreaterThan(1.7);
  expect(zoom).toBeLessThan(2.3);
});

test('an unfinished gift points at what is missing, and survives a reload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Tạo quà' }).click();
  await page.getByLabel('Tên của Kitty').fill('Một');
  await page.getByRole('button', { name: 'Gửi quà' }).click();
  await expect(page.getByLabel('Tên của Doggo')).toBeFocused();
  await expect(page.getByText('Bạn điền tên nhé.')).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: 'Tạo quà' }).click();
  await expect(page.getByLabel('Tên của Kitty')).toHaveValue('Một');
});

test('the maker can try the gift and come back to it', async ({ page }) => {
  await makeGift(page);
  await page.getByRole('button', { name: 'Xong' }).click();
  await page.getByRole('button', { name: 'Chơi thử' }).click();
  await expect(page.getByText('Chặng 1/4')).toBeVisible();
  await page.getByRole('button', { name: 'Tạm dừng' }).click();
  await page.getByRole('button', { name: 'Rời trận' }).click();
  await page.getByRole('button', { name: 'Rời trận' }).click();
  await expect(page.getByLabel('Lá thư cuối')).toHaveValue(LETTER);
});

test('a gift made before gifts had a scenery still opens', async ({ page }) => {
  await page.goto('/');
  const gift = {
    from: 'kitty',
    names: { kitty: 'Một', doggo: 'Hai' },
    faces: {},
    notes: ['', '', ''],
    letter: LETTER,
  };
  const code = '0' + Buffer.from(JSON.stringify(gift)).toString('base64url');
  const receiver = await openElsewhere(page, `${page.url()}#qua=${code}`);
  await openEnvelope(receiver);
  await expect(receiver.getByText('Hai', { exact: true })).toBeVisible();
});

test('even a pair that never moves gets to the letter', async ({ page }) => {
  const receiver = await openElsewhere(page, await makeGift(page));
  await takeOverMatches(receiver);
  await openEnvelope(receiver);
  await receiver.getByRole('button', { name: 'Cùng chơi' }).click();

  let losses = 0;
  for (;;) {
    await matchReady(receiver);
    const state = await receiver.evaluate(async (path) => {
      const { useGameStore } = await import(/* @vite-ignore */ path);
      const scene = window.scene!;
      for (let i = 0; i < 60 * 600; i++) {
        const store = useGameStore.getState();
        if (store.gameState === 'level-up') {
          store.setSelectedUpgrade('damage');
          scene.levelUpSystem.update();
        } else if (store.gameState === 'gift-note') {
          store.setGameState('playing');
        } else if (store.gameState !== 'playing') {
          break;
        }
        scene.step();
      }
      const { gameState, restart } = useGameStore.getState();
      if (gameState === 'game-over') {
        window.scene = undefined;
        restart();
      }
      return gameState as string;
    }, STORE);
    if (state === 'gift-letter') break;
    expect(state).toBe('game-over');
    expect(++losses).toBeLessThan(6);
  }
  console.log(`letter reached after ${losses} losses`);
});

test('someone far away plays alone, with the sender walking along', async ({ page }) => {
  const receiver = await openElsewhere(page, await makeGift(page));
  await takeOverMatches(receiver);
  await openEnvelope(receiver);
  await receiver.getByRole('button', { name: 'Chơi một mình' }).click();
  await matchReady(receiver);
  await expect(receiver.getByText('Người gửi tự đi cùng')).toBeVisible();
  await expect(receiver.locator('[data-stick]')).toHaveCount(1);

  // The receiver walks around at random; the companion has to do its share
  let losses = 0;
  for (;;) {
    await matchReady(receiver);
    const state = await receiver.evaluate(
      async ([storePath, sticksPath]) => {
        const { useGameStore } = await import(/* @vite-ignore */ storePath);
        const { touchSticks } = await import(/* @vite-ignore */ sticksPath);
        const scene = window.scene!;
        for (let i = 0; i < 60 * 600; i++) {
          const store = useGameStore.getState();
          if (store.gameState === 'level-up') {
            store.setSelectedUpgrade('damage');
            scene.levelUpSystem.update();
          } else if (store.gameState === 'gift-note') {
            store.setGameState('playing');
          } else if (store.gameState !== 'playing') {
            break;
          }
          if (i % 80 === 0) {
            const angle = Math.random() * 2 * Math.PI;
            Object.assign(touchSticks.doggo, { x: Math.cos(angle), y: Math.sin(angle) });
          }
          scene.step();
        }
        const { gameState, restart } = useGameStore.getState();
        if (gameState === 'game-over') {
          window.scene = undefined;
          restart();
        }
        return gameState as string;
      },
      [STORE, STICKS] as const,
    );
    if (state === 'gift-letter') break;
    expect(state).toBe('game-over');
    expect(++losses).toBeLessThan(5);
  }
  console.log(`alone: letter reached after ${losses} losses`);
});
