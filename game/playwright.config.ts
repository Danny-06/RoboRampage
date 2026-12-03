import { defineConfig, devices } from '@playwright/test';

const address = 'http://127.0.0.1:5318';

export default defineConfig({
  testDir: 'tests/smoke',
  // A forgotten test.only would silently skip every other test, so it is always an error.
  forbidOnly: true,
  retries: 0,
  reporter: 'list',
  use: { baseURL: address, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // The tests run against a fresh production build, never against a server that happens to be running.
  webServer: {
    command: 'npm run build && npm run preview',
    url: address,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
