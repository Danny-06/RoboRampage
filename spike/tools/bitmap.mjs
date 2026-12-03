// Phase 2 spike: run spike/web/bitmap.html (BitmapData prototypes) in the project's test browser and print the
// result. Throwaway code. usage (from the project folder): node spike/tools/bitmap.mjs
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(root, '.tools', 'ms-playwright');
const { chromium } = createRequire(path.join(root, 'game', 'package.json'))('@playwright/test');
const mounts = {
  '/pixi/': path.join(root, '.tools', 'pixi', '8.23.0', 'package', 'dist'),
  '/spike/': path.join(root, 'spike'),
  '/m/': path.join(root, 'extracted', 'roborampage_original'),
  '/b/': path.join(root, 'extracted', 'assets', 'boss'),
};
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.png': 'image/png' };
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data: blob:";
const texture = fs.readdirSync(path.join(mounts['/m/'], 'assets', 'images')).find((f) => f.includes('TerrainTexture01'));
const debris = fs.readdirSync(path.join(mounts['/b/'], 'frames')).find((f) => f.includes('BossDebrisBodyLeft1'));

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
const problems = [];
try {
  const page = await browser.newPage();
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') problems.push(m.text()); });
  page.on('pageerror', (e) => problems.push('pageerror ' + e.message));
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.host !== 'spike.test') return route.abort();
    const p = decodeURIComponent(url.pathname);
    for (const [prefix, folder] of Object.entries(mounts)) {
      if (!p.startsWith(prefix)) continue;
      const full = path.resolve(folder, p.slice(prefix.length));
      if (!full.startsWith(path.resolve(folder) + path.sep) || !fs.existsSync(full)) break;
      return route.fulfill({ body: fs.readFileSync(full), headers: { 'Content-Security-Policy': CSP },
        contentType: TYPES[path.extname(full)] || 'application/octet-stream' });
    }
    return route.fulfill({ status: 404, body: 'not found' });
  });
  await page.goto('http://spike.test/spike/web/bitmap.html');
  const result = await page.evaluate(([t, d]) => window.run(t, d), [texture, debris]);
  result.problems = problems;
  fs.mkdirSync(path.join(root, 'spike', 'out'), { recursive: true });
  fs.writeFileSync(path.join(root, 'spike', 'out', 'bitmap.json'), JSON.stringify(result, null, 1));
  console.log(JSON.stringify(result, null, 1));
} finally {
  await browser.close();
}
