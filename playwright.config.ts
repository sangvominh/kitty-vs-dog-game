import { defineConfig, devices } from '@playwright/test';

// `built` is what players get. `source` serves the modules one by one, so a test can import a
// scene or a store and drive the match faster than real time.
const BUILT = 'http://localhost:4173';
const SOURCE = 'http://localhost:5173';

export default defineConfig({
  testDir: 'tests',
  timeout: 60_000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: { trace: 'retain-on-failure' },
  projects: [
    {
      name: 'desktop',
      testMatch: 'play.spec.ts',
      use: { baseURL: BUILT, viewport: { width: 1280, height: 720 } },
    },
    {
      name: 'phone',
      testMatch: 'play.spec.ts',
      use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium', baseURL: BUILT },
    },
    { name: 'offline', testMatch: 'offline.spec.ts' },
    { name: 'rules', testMatch: ['match.spec.ts', 'sound.spec.ts'], use: { baseURL: SOURCE } },
    {
      name: 'gift',
      testMatch: 'gift.spec.ts',
      use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium', baseURL: SOURCE },
    },
  ],
  webServer: [
    {
      command: 'npm run build && npm run preview -- --port 4173 --strictPort',
      url: BUILT,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: 'npm run dev -- --port 5173 --strictPort',
      url: SOURCE,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
