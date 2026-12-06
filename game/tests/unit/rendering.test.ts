import { describe, expect, it } from 'vitest';
import type { DisplayObject } from '../../src/flash/display/DisplayObject';
import { ColorTransform } from '../../src/flash/geom/ColorTransform';
import { Rectangle } from '../../src/flash/geom/Rectangle';
import { RendererCamera } from '../../src/game/com/miniclip/box2dgame/rendering/RendererCamera';
import { ScrollingBackground } from '../../src/game/com/miniclip/box2dgame/rendering/ScrollingBackground';
import { Tinter } from '../../src/game/com/miniclip/scrapattack/rendering/spritecontrollers/Tinter';

// Phase 6, batch 12: the camera that follows the game's target window, the hit tint, and the background scroll.

/** The game's camera: a 600 × 600 view, 30 pixels a metre, zoom 1 (GameWrapper.initComposition). */
function gameCamera(): RendererCamera {
  return new RendererCamera(600, 600, 30, 1);
}

function setWindow(c: RendererCamera, x: number, y: number, w: number, h: number): void {
  const r = c.targetWindow!;
  r.x = x;
  r.y = y;
  r.width = w;
  r.height = h;
}

describe('RendererCamera', () => {
  it("moves just enough to bring the game's window into view, and stays there", () => {
    const c = gameCamera();
    setWindow(c, 10, 7, 20, 15); // 300, 210, 600 × 450 in pixels
    c.update();
    expect([c.position.x, c.position.y, c.zoom]).toEqual([300, 60, 1]);
    c.update();
    expect([c.position.x, c.position.y]).toEqual([300, 60]);
  });

  it('zooms out when the window is wider than the view, and never zooms in past where it is', () => {
    const c = gameCamera();
    setWindow(c, 0, 0, 30, 15); // 900 pixels wide
    c.update();
    expect(c.zoom).toBeCloseTo(600 / 900, 10);
    setWindow(c, 0, 0, 10, 10);
    c.update();
    expect(c.zoom).toBeCloseTo(600 / 900, 10);
  });

  it('with inertia, covers a fifth of the way each update, but takes a move under 1 pixel a step at once', () => {
    const c = gameCamera();
    c.inertia = 5;
    setWindow(c, 10, 0, 20, 10); // the right edge is 300 pixels out
    c.update();
    expect(c.position.x).toBe(60);
    const near = gameCamera();
    near.inertia = 5;
    setWindow(near, 0.1, 0, 20, 10); // 3 pixels out: 0.6 a step, so all 3 at once
    near.update();
    expect(near.position.x).toBeCloseTo(3, 10);
  });
});

describe('Tinter', () => {
  it('tints its targets for duration + 1 updates, then gives them a plain colour transform and stops', () => {
    const seen: ColorTransform[] = [];
    const target = {
      transform: {
        set colorTransform(c: ColorTransform) {
          seen.push(c);
        },
      },
    } as unknown as DisplayObject;
    const red = new ColorTransform(0.4, 0.4, 0.4, 1, 153, 0, 0, 0);
    const t = new Tinter(red, 10, [target]);
    t.update(); // not started: nothing
    expect(seen).toHaveLength(0);
    t.start();
    for (let i = 0; i < 14; i++) t.update();
    expect(seen).toHaveLength(12);
    expect(seen.slice(0, 11).every((c) => c === red)).toBe(true);
    expect([seen[11].redMultiplier, seen[11].redOffset]).toEqual([1, 0]);
  });
});

describe('ScrollingBackground', () => {
  function background(depth: number): ScrollingBackground {
    const bg = new ScrollingBackground(gameCamera(), depth);
    // createPanels measures the slices it adds; the test gives the bounds directly.
    (bg as unknown as { _rect: Rectangle })._rect = new Rectangle(0, -1400, 1200, 2000);
    return bg;
  }

  it('moves against the camera at 1/depth of its speed, kept within its bounds', () => {
    const bg = background(1.5);
    bg.camera!.position.x = 300;
    bg.camera!.position.y = -300;
    bg.update();
    expect([bg.x, bg.y]).toEqual([-200, 200]);
    bg.camera!.position.x = -300; // left of the bounds: held at -left
    bg.camera!.position.y = -3000; // above them: held at -top
    bg.update();
    expect([bg.x + 0, bg.y]).toEqual([0, 1400]); // + 0: -left is -0
    // As in the original, the far edge holds the background at -right, not at its right edge less the view.
    bg.camera!.position.x = 6000;
    bg.update();
    expect(bg.x).toBe(-1200);
  });

  it('a locked direction is left alone', () => {
    const bg = background(2);
    bg.lockV = true;
    bg.y = 5;
    bg.camera!.position.x = 100;
    bg.camera!.position.y = 100;
    bg.update();
    expect([bg.x, bg.y]).toEqual([-50, 5]);
  });
});
