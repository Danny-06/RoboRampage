// Phase 3 parity test: plays every frame of every sprite with the game's timeline player (game/src/runtime) in
// headless Chromium and compares it with the decompiler's frame renders (extracted/<swf>/frames).
//
// usage (from the project folder, after `python -I -u tools/assets_pipeline.py build`):
//   node game/node_modules/vite/bin/vite.js build --config game/vite.parity.config.ts
//   node tools/asset_parity.mjs [swf url ...]          e.g. assets/boss.swf; default: all 16
//
// Writes reports/assets/parity/: parity.json (every frame's score), index.html (the worst sprites, with the
// expected image, ours and the difference), worst/*.png. The browser gets every file from this script
// (page.route): no server, no request leaves the PC.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const root = path.resolve(import.meta.dirname, '..');
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(root, '.tools', 'ms-playwright');
const { chromium } = createRequire(path.join(root, 'game', 'package.json'))('@playwright/test');

const pub = path.join(root, 'game', 'public');
const outDir = process.env.PARITY_OUT ? path.resolve(process.env.PARITY_OUT) : path.join(root, 'reports', 'assets', 'parity');
const manifest = JSON.parse(fs.readFileSync(path.join(pub, 'assets-manifest.json'), 'utf8'));
const swfs = [...new Set(Object.values(manifest).map((e) => e.swf))].sort();
const only = process.argv.slice(2);
const mounts = {
  '/parity/': path.join(root, 'build', 'parity'),
  '/public/': pub,
  '/extracted/': path.join(root, 'extracted'),
};
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png',
  '.map': 'application/json' };

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(path.join(outDir, 'worst'), { recursive: true });

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
const consoleErrors = [];
const report = { date: new Date().toISOString().slice(0, 10), scripts: false, swfs: [] };
try {
  const page = await browser.newPage();
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') consoleErrors.push(m.text().slice(0, 300));
  });
  page.on('pageerror', (e) => consoleErrors.push('pageerror ' + e.message));
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.host !== 'parity.test') return route.abort();
    const p = decodeURIComponent(url.pathname);
    for (const [prefix, folder] of Object.entries(mounts)) {
      if (!p.startsWith(prefix)) continue;
      const full = path.resolve(folder, p.slice(prefix.length));
      if (!full.startsWith(path.resolve(folder) + path.sep) || !fs.existsSync(full)) break;
      return route.fulfill({ body: fs.readFileSync(full),
        contentType: TYPES[path.extname(full)] || 'application/octet-stream' });
    }
    return route.fulfill({ status: 404, body: 'not found' });
  });
  await page.goto('http://parity.test/parity/index.html' + (process.env.PARITY_OFF ? '?off=' + process.env.PARITY_OFF : ''));
  await page.waitForFunction(() => window.parity !== undefined);
  report.renderer = await page.evaluate(() => window.parity.init());
  report.selfTest = await page.evaluate(() => window.parity.selfTest());
  console.log('renderer', report.renderer, 'self-test', JSON.stringify(report.selfTest));
  // Values worked out by hand: backdrop 192 under 64; orange (255, 51, 0) under 64. Off by at most 1.
  const st = report.selfTest;
  const near = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= 1);
  const grey = { normal: 64, screen: 208, multiply: 48, overlay: 160 };
  const wrong = [];
  if (!near(st.half, [127, 127, 127, 127])) wrong.push('read-back');
  for (const k of ['blends', 'onContainer', 'nested']) {
    for (const [m, v] of Object.entries(grey)) if (!near([st[k][m]], [v])) wrong.push(`${k}.${m}`);
  }
  if (!near(st.overlayOnClear, [64, 64, 64, 255])) wrong.push('overlayOnClear');
  if (!near(st.orange, [255, 51, 0, 255])) wrong.push('colour transform');
  if (!near(st.overFiltered.screen, [255, 102, 64, 255])) wrong.push('overFiltered.screen');
  if (!near(st.overFiltered.overlay, [255, 26, 0, 255])) wrong.push('overFiltered.overlay');
  report.selfTestFailures = wrong;
  if (wrong.length) console.log('SELF-TEST FAILED:', wrong.join(', '));

  for (const swf of swfs) {
    if (only.length && !only.includes(swf)) continue;
    const url = swf.replace(/\.swf$/, '');
    const name = path.posix.basename(url);
    const framesRoot = path.join(root, 'extracted', ...url.split('/'), 'frames');
    const dirs = {};
    for (const d of fs.existsSync(framesRoot) ? fs.readdirSync(framesRoot) : []) {
      const m = /^DefineSprite_(\d+)/.exec(d);
      if (m) dirs[m[1]] = d;
    }
    // Frame scripts off: the decompiler's renders do not run them. They are checked on their own below.
    const counts = await page.evaluate(([b, n]) => window.parity.load(b, n, false), [`/public/${url}/`, name]);
    if (process.env.PARITY_PROBE) {
      // Diagnostics: one image per layer prefix of the given sprite, then stop.
      const shots = await page.evaluate((i) => window.parity.probe(i), Number(process.env.PARITY_PROBE));
      shots.forEach((s, k) => fs.writeFileSync(path.join(outDir, `probe-${process.env.PARITY_PROBE}-${k + 1}.png`),
        Buffer.from(s.split(',')[1], 'base64')));
      console.log('probe images', shots.length);
      continue;
    }
    const stops = await page.evaluate(() => window.parity.checkStops());
    const entry = { swf, counts, stops, sprites: [] };
    report.swfs.push(entry);
    const pick = (process.env.PARITY_IDS || '').split(',').filter(Boolean).map(Number);
    const ids = Object.keys(dirs).map(Number).filter((i) => !pick.length || pick.includes(i)).sort((a, b) => a - b);
    for (const id of ids) {
      const files = fs.readdirSync(path.join(framesRoot, dirs[id])).filter((f) => /^\d+\.png$/.test(f))
        .sort((a, b) => parseInt(a) - parseInt(b));
      if (process.env.PARITY_FRAMES) files.splice(Number(process.env.PARITY_FRAMES));
      const urls = files.map((f) => `/extracted/${url}/frames/${encodeURIComponent(dirs[id])}/${f}`);
      let r;
      try {
        r = await page.evaluate(([i, u]) => window.parity.runSprite(i, u), [id, urls]);
      } catch (e) {
        entry.sprites.push({ id, dir: dirs[id], error: String(e.message || e).slice(0, 500) });
        console.log(`${swf} ${dirs[id]}: ERROR ${String(e.message || e).slice(0, 200)}`);
        continue;
      }
      const img = `${name}_${dirs[id]}_f${r.worst.f}.png`.replace(/[^\w.-]/g, '_');
      fs.writeFileSync(path.join(outDir, 'worst', img), Buffer.from(r.worst.image.split(',')[1], 'base64'));
      const mean = r.frames.reduce((s, f) => s + f.mean, 0) / r.frames.length;
      entry.sprites.push({ id, dir: dirs[id], frames: r.frames.length, mean: +mean.toFixed(3),
        worstFrame: r.worst.f, worstMean: +r.worst.mean.toFixed(3),
        over32: Math.max(...r.frames.map((f) => f.over32)), textFields: r.textFields, ...r.first, image: img,
        ms: Math.round(r.ms), perFrame: r.frames });
      console.log(`${swf} ${dirs[id]}: ${r.frames.length} frames, mean ${mean.toFixed(2)}, worst f${r.worst.f} ` +
        `${r.worst.mean.toFixed(2)}${r.textFields ? ', text fields ' + r.textFields : ''}`);
    }
    entry.stats = await page.evaluate(() => window.parity.stats());
  }
} finally {
  await browser.close();
}
report.consoleErrors = [...new Set(consoleErrors)];
fs.writeFileSync(path.join(outDir, 'parity.json'), JSON.stringify(report, null, 1));

// Summary and the contact sheet of the worst sprites.
const all = report.swfs.flatMap((s) => s.sprites.map((p) => ({ swf: s.swf, ...p })));
const scored = all.filter((p) => !p.error).sort((a, b) => b.mean - a.mean);
const bands = [[0, 1], [1, 2], [2, 5], [5, 15], [15, Infinity]];
const lines = [`sprites ${all.length}, frames ${scored.reduce((s, p) => s + p.frames, 0)}, ` +
  `errors ${all.length - scored.length}, console messages ${report.consoleErrors.length}`];
for (const [lo, hi] of bands) {
  lines.push(`  mean ${lo}–${hi === Infinity ? '' : hi}: ${scored.filter((p) => p.mean >= lo && p.mean < hi).length}`);
}
for (const s of report.swfs) {
  const bad = s.stops.filter((x) => x.frameAfter !== x.stop[x.stop.length - 1]);
  if (s.stops.length) lines.push(`  ${s.swf}: ${s.stops.length} clips with stop(), ${bad.length} not stopped there`);
}
console.log(lines.join('\n'));
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const rows = scored.slice(0, 60).map((p) => `<tr><td>${esc(p.swf)}</td><td>${esc(p.dir)}</td><td>${p.frames}</td>` +
  `<td>${p.mean}</td><td>${p.worstFrame}: ${p.worstMean}</td><td>${p.textFields || ''}</td>` +
  `<td><img src="worst/${esc(p.image)}" loading="lazy"></td></tr>`).join('\n');
fs.writeFileSync(path.join(outDir, 'index.html'), `<!DOCTYPE html><meta charset="utf-8"><title>Asset parity</title>
<style>body{font:13px sans-serif;background:#222;color:#ddd}td{vertical-align:top;padding:4px}img{max-width:900px;
image-rendering:pixelated}</style>
<h1>Asset parity, ${report.date}</h1><pre>${esc(lines.join('\n'))}</pre>
<p>Each image: the decompiler's render, ours, and the difference (red: over 32 of 255; green: 8 to 32).</p>
<table><tr><th>SWF</th><th>sprite</th><th>frames</th><th>mean</th><th>worst frame</th><th>text fields</th><th></th></tr>
${rows}</table>`);

// Exit code: 1 if the self-test failed, a sprite could not be played, or a clip did not stop where its script says.
const stopFailures = report.swfs.flatMap((s) => s.stops.filter((x) => x.frameAfter !== x.stop[x.stop.length - 1]));
if ((report.selfTestFailures || []).length || all.length !== scored.length || stopFailures.length) process.exit(1);