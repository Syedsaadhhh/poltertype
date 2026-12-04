import { defineConfig, devices } from '@playwright/test';

// E2E_PROD=1 runs the same journey against the built output served by `vite preview`.
const prod = process.env.E2E_PROD === '1';
const port = prod ? 4174 : 5174;
const baseURL = `http://127.0.0.1:${port}/`;

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: true,
  retries: 0,
  reporter: 'list',
  timeout: 30_000,
  use: {
    baseURL,
    acceptDownloads: true,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: prod
      ? `npm.cmd run preview -- --host 127.0.0.1 --port ${port} --strictPort`
      : `npm.cmd run dev -- --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
