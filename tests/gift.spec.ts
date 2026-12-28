import { expect, test, type Page } from '@playwright/test';
import { autoplay, matchReady, STORE, takeOverMatches } from './drive';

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
  await page.getByLabel('Chặng 1').fill('Lời thứ nhất');
  await page.getByLabel('Chặng 3').fill('Lời thứ ba');
  await page.getByLabel('Lá thư cuối').fill(LETTER);
  await page.getByRole('button', { name: 'Gửi quà' }).click();
  return page.getByLabel('Link món quà').inputValue();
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
    'Người gửi gửi Người nhận một món quà',
  );
  await expect(receiver.locator('img[src^="data:image/jpeg"]')).toHaveCount(1);
  await expect(receiver.getByText(LETTER)).toHaveCount(0);

  await takeOverMatches(receiver);
  await receiver.getByRole('button', { name: 'Mở quà' }).click();
  await matchReady(receiver);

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
  await expect(receiver.getByText('Mình cùng đi tiếp nhé!')).toBeVisible();

  // The letter can be read again without playing
  await receiver.reload();
  await receiver.getByRole('button', { name: 'Đọc lại thư' }).click();
  await expect(receiver.getByText('Mình cùng đi tiếp nhé!')).toBeVisible();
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
  await receiver.getByRole('button', { name: 'Chơi tiếp chặng 4' }).click();
  await matchReady(receiver);
  await expect(receiver.getByText('Hạ Người Yêu Cũ!')).toBeVisible();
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
