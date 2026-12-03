// Runs the Playwright command line with its test browser kept inside this project
// (<project>/.tools/ms-playwright) instead of the per-user folder Playwright uses by default.
// Usage: node scripts/pw.mjs <any playwright arguments>, for example: node scripts/pw.mjs test
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';

const browsers = path.resolve(import.meta.dirname, '../../.tools/ms-playwright');
const cli = createRequire(import.meta.url).resolve('@playwright/test/cli');

const result = spawnSync(process.execPath, [cli, ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: { ...process.env, PLAYWRIGHT_BROWSERS_PATH: browsers },
});
if (result.error) throw result.error;
process.exit(result.status ?? 1);
