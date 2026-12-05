import { defineConfig, devices } from '@playwright/test';

const address = 'http://127.0.0.1:5318';

export default defineConfig({
  testDir: 'tests/smoke',
  // A forgotten test.only would silently skip every other test, so it is always an error.
  forbidOnly: true,
  retries: 0,
  reporter: 'list',
  use: { baseURL: address, trace: 'retain-on-failure' },
  // Muted: the game plays its title music as soon as it boots. On the GPU: without it headless Chromium draws WebGL
  // in software (SwiftShader), where one frame of the main menu takes about 0.6 s instead of 2-5 ms, and the page
  // answers too slowly for the tests (measured in Phase 5).
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        launchOptions: { args: ['--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist'] },
      },
    },
  ],
  // The tests run against a fresh production build, never against a server that happens to be running.
  webServer: {
    command: 'npm run build && npm run preview',
    url: address,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
