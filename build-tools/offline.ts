import { createHash } from 'crypto';
import fs from 'fs';
import path from 'path';
import type { Plugin } from 'vite';

const TEMPLATE = path.join(import.meta.dirname, 'sw.js');

/** Write sw.js into a finished build, listing every file the game needs without a network */
export function writeServiceWorker(dist: string): void {
  const files = fs
    .readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name !== 'sw.js' && !entry.name.startsWith('.'))
    .map((entry) => path.join(entry.parentPath, entry.name))
    .sort()
    .map((file) => [
      path.relative(dist, file).split(path.sep).join('/'),
      `sha256-${createHash('sha256').update(fs.readFileSync(file)).digest('base64')}`,
    ]);
  const list = JSON.stringify(files, null, 2);
  const version = createHash('sha256').update(list).digest('hex').slice(0, 12);
  const worker = fs
    .readFileSync(TEMPLATE, 'utf8')
    .replace('__VERSION__', () => version)
    .replace('__FILES__', () => list);
  fs.writeFileSync(path.join(dist, 'sw.js'), worker);
}

/** Vite plugin: after a build, add the service worker that lets the game open offline */
export function offline(): Plugin {
  let dist = '';
  return {
    name: 'offline',
    apply: 'build',
    configResolved(config) {
      dist = path.resolve(config.root, config.build.outDir);
    },
    // By now the files of public/ are in the build too
    writeBundle() {
      writeServiceWorker(dist);
    },
  };
}
