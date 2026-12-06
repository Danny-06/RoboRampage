// The banner that shows an award just earned (docs/deviations.md DV11), drawn in the game on the page additions'
// layer (src/ui), at the top of the stage under the HUD, while the game's own "new award" voice plays. Banners for
// awards earned close together show one after the other.
import { Sprite } from '../flash/display/Sprite';
import { nameWidget, onUiFrame, uiRoot, uiStage } from '../ui/root';
import { drawMedal, GOLD, roundRect, shape, text, WHITE, YELLOW } from '../ui/widgets';
import { awardInfo } from './awards';

const WIDTH = 280;
const HEIGHT = 54;
const TOP = 62;
/** How long each banner shows, in ms, and how long it takes to come in and go. */
const SHOW_MS = 3500;
const FADE_MS = 250;

const queue: number[] = [];
let showing = false;

/** Shows the banner for award `id` (after any already showing). Nothing happens without a game on the page. */
export function showAwardBanner(id: number): void {
  if (!uiRoot() || !awardInfo(id)) return;
  queue.push(id);
  if (!showing) next();
}

function next(): void {
  const id = queue.shift();
  const root = uiRoot();
  const stage = uiStage();
  const info = id === undefined ? null : awardInfo(id);
  if (!root || !stage || !info) {
    showing = false;
    return;
  }
  showing = true;
  const banner = new Sprite();
  banner.name = 'awardBanner';
  banner.mouseEnabled = false;
  banner.mouseChildren = false;
  banner.addChild(
    shape((g) => {
      roundRect(g, 2, 4, WIDTH, HEIGHT, 9, 0x000000, 0.45);
      roundRect(g, 0, 0, WIDTH, HEIGHT, 8, 0x14120f, 0.95, { width: 2, color: GOLD });
      drawMedal(g, 30, HEIGHT / 2, 17, true);
    }),
  );
  const title = text('NEW AWARD', { size: 13, color: YELLOW, letterSpacing: 1 });
  title.x = 56;
  title.y = 7;
  const name = text(info.name, { size: 21, color: WHITE, outline: true });
  name.x = 56;
  name.y = 22;
  banner.addChild(title);
  banner.addChild(name);
  banner.x = Math.round((stage.stageWidth - WIDTH) / 2);
  banner.y = TOP;
  root.addChild(banner);
  nameWidget('award-banner', banner, () => `NEW AWARD ${info.name}`);
  const start = performance.now();
  const stop = onUiFrame(() => {
    const t = performance.now() - start;
    const k = Math.min(1, t / FADE_MS, Math.max(0, (SHOW_MS - t) / FADE_MS));
    banner.alpha = k;
    banner.y = TOP - Math.round((1 - Math.min(1, t / FADE_MS)) * 12);
    if (t >= SHOW_MS) {
      stop();
      banner.parent?.removeChild(banner);
      next();
    }
  });
}
