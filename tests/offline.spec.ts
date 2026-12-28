import { expect, test, type Page } from '@playwright/test';
import fs from 'fs';
import http from 'http';
import type { AddressInfo } from 'net';
import os from 'os';
import path from 'path';
import { writeServiceWorker } from '../build-tools/offline';

const BASE = '/kitty-vs-dog-game/';
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};

/** The build on a sub-path with GitHub Pages' ten-minute caching, on a server that can go away */
class Site {
  readonly dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kitty-site-'));
  /** Leave requests unanswered, like a phone with one bar of signal */
  stalled = false;
  port = 0;
  private server?: http.Server;

  constructor() {
    fs.cpSync('dist', this.dir, { recursive: true });
  }

  get url() {
    return `http://localhost:${this.port}${BASE}`;
  }

  async start() {
    this.server = http.createServer((req, res) => {
      if (this.stalled) return;
      const { pathname } = new URL(req.url!, 'http://localhost');
      const name = pathname.startsWith(BASE) ? pathname.slice(BASE.length) || 'index.html' : '';
      const file = path.join(this.dir, name);
      if (!name || !fs.existsSync(file)) {
        res.writeHead(404).end();
        return;
      }
      res.writeHead(200, {
        'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream',
        'Cache-Control': 'max-age=600',
      });
      res.end(fs.readFileSync(file));
    });
    await new Promise<void>((done) => this.server!.listen(this.port, 'localhost', done));
    this.port = (this.server.address() as AddressInfo).port;
  }

  async stop() {
    const { server } = this;
    this.server = undefined;
    if (!server) return;
    server.closeAllConnections();
    await new Promise((done) => server.close(done));
  }

  /** Put a new build online, recognisable by its title */
  deploy(title: string) {
    const index = path.join(this.dir, 'index.html');
    const html = fs.readFileSync(index, 'utf8');
    fs.writeFileSync(index, html.replace(/<title>.*<\/title>/, `<title>${title}</title>`));
    fs.appendFileSync(path.join(this.dir, 'assets/enemy-deadline.svg'), `<!-- ${title} -->`);
    writeServiceWorker(this.dir);
  }
}

const savedCopies = (page: Page) => page.evaluate(() => caches.keys());
const startButton = (page: Page) => page.getByRole('button', { name: 'Bắt đầu' });

let site: Site;

test.beforeEach(async ({ page }) => {
  site = new Site();
  await site.start();
  await page.goto(site.url);
  await page.evaluate(() => navigator.serviceWorker.ready);
});

test.afterEach(async () => {
  await site.stop();
  fs.rmSync(site.dir, { recursive: true, force: true });
});

test('after one visit the game opens and plays without a network', async ({ page, context }) => {
  await site.stop();
  await page.close();
  const offline = await context.newPage();
  const errors: string[] = [];
  offline.on('pageerror', (error) => errors.push(error.message));
  const failed: string[] = [];
  offline.on('requestfailed', (request) => failed.push(new URL(request.url()).pathname));

  // What a chat app may add to a link, and what the game may keep after the "#"
  await offline.goto(`${site.url}?fbclid=abc#qua`);
  expect(new URL(offline.url()).hash).toBe('#qua');
  await startButton(offline).click();
  await expect(offline.getByText('00:02')).toBeVisible({ timeout: 20_000 });
  const fontReady = await offline.evaluate(
    async () => (await document.fonts.load("24px 'Material Icons Round'", 'play_arrow')).length > 0,
  );
  expect(fontReady).toBe(true);
  expect(errors).toEqual([]);
  // The player's own local-data/ folder is never part of the published game
  expect(failed.filter((file) => !file.includes('/local-data/'))).toEqual([]);
});

test('a new deploy shows on the next open, and is then the offline copy', async ({ page }) => {
  const [before] = await savedCopies(page);
  site.deploy('Bản mới');
  await page.goto(site.url);
  await expect(page).toHaveTitle('Bản mới');
  // Images keep their name between builds, so they must be new as well
  const image = await page.evaluate(async () => (await fetch('assets/enemy-deadline.svg')).text());
  expect(image).toContain('Bản mới');

  await expect.poll(() => savedCopies(page)).not.toContain(before);
  expect(await savedCopies(page)).toHaveLength(1);
  await site.stop();
  await page.reload();
  await expect(page).toHaveTitle('Bản mới');
  await expect(startButton(page)).toBeVisible();
});

test('a half-finished deploy does not replace the working copy', async ({ page }) => {
  const before = await savedCopies(page);
  site.deploy('Bản mới');
  // The new sw.js is online while index.html is still another version
  fs.appendFileSync(path.join(site.dir, 'index.html'), '<!-- other version -->');
  const outcome = await page.evaluate(async () => {
    const registration = (await navigator.serviceWorker.getRegistration())!;
    await registration.update();
    const worker = registration.installing;
    if (!worker) return 'no new worker';
    return new Promise((done) => {
      worker.addEventListener('statechange', () => done(worker.state));
    });
  });
  expect(outcome).toBe('redundant');
  await site.stop();
  await page.reload();
  await expect(startButton(page)).toBeVisible();
  expect(await savedCopies(page)).toContain(before[0]);
});

test('a network that never answers falls back to the copy', async ({ page }) => {
  site.stalled = true;
  await page.reload({ waitUntil: 'commit' });
  await expect(startButton(page)).toBeVisible({ timeout: 10_000 });
});
