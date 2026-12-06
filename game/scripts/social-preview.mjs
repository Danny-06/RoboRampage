// Makes public/social-preview.png, the 1200x630 picture that link previews show (the og:image and twitter:image
// tags in index.html): the game's title screen beside its name. Uses the project's test browser in
// <project>/.tools/ms-playwright, and the dev server, which must be running (npm run dev).
// Usage, from game/: node scripts/social-preview.mjs
import { writeFileSync } from 'node:fs';
import path from 'node:path';

process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve(import.meta.dirname, '../../.tools/ms-playwright');
const { chromium } = await import('@playwright/test');

const SITE = 'http://127.0.0.1:5317/';
const OUT = path.resolve(import.meta.dirname, '../public/social-preview.png');

// Software WebGL: the headless browser cannot screenshot a GPU canvas here.
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  // The title screen, with the stage at its own 600x600 size.
  const game = await browser.newPage({ viewport: { width: 600, height: 600 } });
  await game.goto(SITE);
  await game.locator('body[data-ready="true"]').waitFor({ state: 'attached', timeout: 60_000 });
  // The menu's own buttons drawn in the game (src/ui) are up.
  await game.waitForFunction(
    () => globalThis.__rrUi?.widgets().some((w) => w.name === 'menu:settings' && w.visible),
    null,
    { timeout: 60_000 },
  );
  await game.waitForTimeout(1500);
  // The page's own chips over the stage are not part of the game.
  await game.addStyleTag({ content: '#dev-overlay, #volume-control { display: none !important; }' });
  const shot = await game.screenshot({ clip: { x: 0, y: 0, width: 600, height: 600 } });

  const card = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await card.setContent(`<!doctype html><html><body style="margin:0">
    <div style="width:1200px;height:630px;display:flex;align-items:center;gap:56px;box-sizing:border-box;
      padding:15px 60px 15px 15px;background:radial-gradient(900px 500px at 85% 20%,#3a2a12,transparent 70%),
      radial-gradient(700px 500px at 70% 110%,#14202e,transparent 70%),#0d0c0a;color:#fff;
      font-family:'Segoe UI',system-ui,sans-serif">
      <img src="data:image/png;base64,${shot.toString('base64')}" width="600" height="600"
        style="border-radius:10px;box-shadow:0 0 0 2px #b88a2a,0 18px 40px rgba(0,0,0,.7)">
      <div style="display:flex;flex-direction:column;gap:22px">
        <div style="font:900 64px/0.95 Impact,'Arial Black',sans-serif;letter-spacing:2px;
          text-shadow:0 4px 0 #5b4a26">ROBO<br>RAMPAGE</div>
        <div style="font-size:27px;line-height:1.3;color:#e7dcc6">The 2010 Flash game, playable in the browser
          again.</div>
        <div style="font-size:20px;color:#ffb02e;font-weight:600">A preservation project</div>
      </div>
    </div></body></html>`);
  writeFileSync(OUT, await card.screenshot({ clip: { x: 0, y: 0, width: 1200, height: 630 } }));
  console.log(`wrote ${OUT}`);
} finally {
  await browser.close();
}
