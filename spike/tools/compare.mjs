// Phase 2 spike: play every sprite of one SWF with the spike player in the project's test browser and compare
// each frame with the decompiler's frame render. Throwaway code.
//
// usage (from the project folder):
//   node spike/tools/compare.mjs <swf json> <extracted swf folder> <out folder> [sprite id ...]
// The browser gets every file from this script (page.route); no server, no request leaves the PC.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(root, '.tools', 'ms-playwright');
const { chromium } = createRequire(path.join(root, 'game', 'package.json'))('@playwright/test');

const [jsonPath, swfDir, outDir, ...only] = process.argv.slice(2);
if (!jsonPath || !swfDir || !outDir) {
  console.error('usage: node spike/tools/compare.mjs <swf json> <extracted swf folder> <out folder> [ids]');
  process.exit(2);
}
const resolution = Number(process.env.SPIKE_RESOLUTION || 1);
const mounts = {
  '/pixi/': path.join(root, '.tools', 'pixi', '8.23.0', 'package', 'dist'),
  '/spike/': path.join(root, 'spike'),
  '/x/': path.resolve(swfDir),
};
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png' };
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data: blob:; " +
  "style-src 'self' 'unsafe-inline'; worker-src 'self' blob:";

const doc = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
const framesRoot = path.join(swfDir, 'frames');
const dirs = {};
for (const d of fs.readdirSync(framesRoot)) {
  const m = /^DefineSprite_(\d+)/.exec(d);
  if (m) dirs[m[1]] = d;
}
const ids = (only.length ? only : Object.keys(doc.sprites).filter((id) => !doc.sprites[id].button))
  .filter((id) => dirs[id]);

fs.mkdirSync(path.join(outDir, 'worst'), { recursive: true });
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
const failures = [];
try {
  const page = await browser.newPage();
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') failures.push(m.text()); });
  page.on('pageerror', (e) => failures.push('pageerror ' + e.message));
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.host !== 'spike.test') return route.abort();
    const p = decodeURIComponent(url.pathname);
    if (p === '/doc.json') return route.fulfill({ body: fs.readFileSync(jsonPath), contentType: TYPES['.json'] });
    for (const [prefix, folder] of Object.entries(mounts)) {
      if (!p.startsWith(prefix)) continue;
      const full = path.resolve(folder, p.slice(prefix.length));
      if (!full.startsWith(path.resolve(folder) + path.sep) || !fs.existsSync(full)) break;
      return route.fulfill({ body: fs.readFileSync(full), headers: { 'Content-Security-Policy': CSP },
        contentType: TYPES[path.extname(full)] || 'application/octet-stream' });
    }
    return route.fulfill({ status: 404, body: 'not found' });
  });
  if (process.env.SPIKE_DEBUG) {
    await page.addInitScript((d) => { window.SPIKE_DEBUG = JSON.parse(d); }, process.env.SPIKE_DEBUG);
  }
  await page.goto('http://spike.test/spike/web/compare.html');
  const scaleMode = process.env.SPIKE_SCALE || 'linear';
  const info = await page.evaluate(([r, s]) => window.harness.init('/doc.json', '/x/', r, s), [resolution, scaleMode]);
  console.log('renderer', info.renderer, 'shapes', info.shapes, 'resolution', resolution, 'scaleMode', scaleMode);
  console.log('readback self-test', JSON.stringify(await page.evaluate(() => window.harness.selfTest())));

  const results = [];
  for (const id of ids) {
    const files = fs.readdirSync(path.join(framesRoot, dirs[id])).filter((f) => /^\d+\.png$/.test(f))
      .sort((a, b) => parseInt(a) - parseInt(b));
    const n = Math.min(files.length, doc.sprites[id].frames.length);
    const urls = files.slice(0, n).map((f) => `/x/frames/${encodeURIComponent(dirs[id])}/${f}`);
    const r = await page.evaluate(([i, u]) => window.harness.runSprite(i, u), [id, urls]);
    const png = Buffer.from(r.worst.image.split(',')[1], 'base64');
    fs.writeFileSync(path.join(outDir, 'worst', `${dirs[id]}_f${r.worst.f}.png`), png);
    const mean = r.frames.reduce((s, f) => s + f.mean, 0) / r.frames.length;
    const over32 = Math.max(...r.frames.map((f) => f.over32));
    results.push({ id, dir: dirs[id], frames: r.frames.length, pngFrames: files.length, defFrames:
      doc.sprites[id].frames.length, meanDiff: +mean.toFixed(3), worstFrame: r.worst.f,
      worstMean: +r.worst.mean.toFixed(3), maxOver32: over32, ...r.first, ms: Math.round(r.ms), perFrame: r.frames });
    console.log(`${dirs[id]}: ${r.frames.length} frames, mean ${mean.toFixed(2)}, worst f${r.worst.f} ` +
      `${r.worst.mean.toFixed(2)}, >32 max ${(over32 * 100).toFixed(1)}%, size ${r.first.expW}x${r.first.expH} ` +
      `bounds ${r.first.boundsW.toFixed(1)}x${r.first.boundsH.toFixed(1)} shift ${r.first.shiftX},${r.first.shiftY}`);
  }
  const timing = [];
  for (const id of (process.env.SPIKE_TIME || '').split(',').filter(Boolean)) {
    timing.push({ id, ...(await page.evaluate(([i]) => window.harness.timeSprite(i, 300), [id])) });
  }
  const stats = await page.evaluate(() => window.harness.stats());
  fs.writeFileSync(path.join(outDir, 'compare.json'), JSON.stringify({ renderer: info.renderer, resolution, stats,
    timing, failures, results }, null, 1));
  console.log('stats', JSON.stringify(stats));
  if (timing.length) console.log('timing', JSON.stringify(timing));
  console.log('console errors/warnings:', failures.length);
  for (const f of [...new Set(failures)].slice(0, 15)) console.log('  ' + f.slice(0, 300));
} finally {
  await browser.close();
}
