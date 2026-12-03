// Phase 3, step 3: rasterise SVG files with the project's test browser (Chromium headless shell, Playwright).
//
// usage: node tools/asset_raster.mjs <jobs.json>
//   jobs.json: [{"svg": absolute path, "out": absolute path of the PNG to write, "w", "h", "scale"}, ...]
//
// Each SVG is drawn as an image (an <img> from a blob URL): an SVG used as an image never runs script and never
// loads anything from outside, so decompiler output stays data. On top of that every network request of the page
// is refused. The canvas is ceil(w*scale) x ceil(h*scale) pixels; the PNG comes from canvas.toBlob.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(root, '.tools', 'ms-playwright');
const { chromium } = createRequire(path.join(root, 'game', 'package.json'))('@playwright/test');

const jobsPath = process.argv[2];
if (!jobsPath) {
  console.error('usage: node tools/asset_raster.mjs <jobs.json>');
  process.exit(2);
}
const jobs = JSON.parse(fs.readFileSync(jobsPath, 'utf8'));

const browser = await chromium.launch({ args: ['--disable-gpu', '--force-color-profile=srgb'] });
let failed = 0;
try {
  const context = await browser.newContext({ deviceScaleFactor: 1 });
  await context.route('**/*', (route) => route.abort());
  const page = await context.newPage();
  await page.setContent('<!DOCTYPE html><meta charset="utf-8"><body></body>');
  let done = 0;
  for (const job of jobs) {
    const svg = fs.readFileSync(job.svg, 'utf8');
    const res = await page.evaluate(async ({ svg, w, h, scale }) => {
      const blob = new Blob([svg], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      try {
        const img = new Image();
        img.decoding = 'sync';
        img.src = url;
        await img.decode();
        const cw = Math.ceil(w * scale - 1e-6);
        const ch = Math.ceil(h * scale - 1e-6);
        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w * scale, h * scale);
        const png = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
        const bytes = new Uint8Array(await png.arrayBuffer());
        let bin = '';
        for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        return { ok: true, w: cw, h: ch, png: btoa(bin) };
      } catch (e) {
        return { ok: false, error: String(e) };
      } finally {
        URL.revokeObjectURL(url);
      }
    }, { svg, w: job.w, h: job.h, scale: job.scale });
    if (!res.ok) {
      console.error(`FAILED ${job.svg}: ${res.error}`);
      failed += 1;
      continue;
    }
    fs.mkdirSync(path.dirname(job.out), { recursive: true });
    fs.writeFileSync(job.out, Buffer.from(res.png, 'base64'));
    done += 1;
    if (done % 100 === 0) console.log(`${done} of ${jobs.length}`);
  }
  console.log(`rasterised ${done} of ${jobs.length}, ${failed} failed`);
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
