import { describe, expect, it } from 'vitest';
import { Point } from '../../src/flash/geom/Point';
import { VERSION_TILT } from '../../src/game/splashscreen_fla/DropShip_6';

// Phase 7: the version label's tilt. The original's DropShip_6 gives mcVersion a Matrix3D, which Flash draws with
// the stage's default perspective; the port draws a 2D matrix fitted to that. This checks the fit over the text.

const M3D = [
  0.951208, -0.300334, -0.070731, 0, 0.145881, 0.235754, 0.960801, 0, -0.271886, -0.92424, 0.268064, 0,
  83.552414, 47.281754, 0.040971, 1,
];
/** Flash's default PerspectiveProjection on a 600 × 600 stage: field of view 55°, centre (300, 300). */
const FOCAL = 300 / Math.tan(((55 / 2) * Math.PI) / 180);
const SHIP = { x: -20, y: -33 }; // the dropship on the main menu

/** Where Flash draws a point of mcVersion, in the dropship's coordinates. */
function flash(x: number, y: number): [number, number] {
  const X = M3D[0] * x + M3D[4] * y + M3D[12] + SHIP.x;
  const Y = M3D[1] * x + M3D[5] * y + M3D[13] + SHIP.y;
  const Z = M3D[2] * x + M3D[6] * y + M3D[14];
  const s = FOCAL / (FOCAL + Z);
  return [300 + (X - 300) * s - SHIP.x, 300 + (Y - 300) * s - SHIP.y];
}

describe('DropShip_6 version label', () => {
  it('the 2D tilt is within half a pixel of Flash’s perspective drawing over the text "v1.0.9"', () => {
    // The text field sits at (-60.45, -6.7) in mcVersion once the menu moves it 20 px left; its glyphs, in
    // Impact at size 20, cover about x -58 to -12 and y -4 to 20.
    let worst = 0;
    for (let x = -58; x <= -12; x += 2)
      for (let y = -4; y <= 20; y += 2) {
        const [fx, fy] = flash(x, y);
        const p = VERSION_TILT.transformPoint(new Point(x, y));
        worst = Math.max(worst, Math.hypot(p.x - fx, p.y - fy));
      }
    expect(worst).toBeLessThan(0.5);
  });

  it('puts the label on the stage, near the top left, where the original shows it', () => {
    const corners = [
      [-58, -4],
      [-12, 20],
    ].map(([x, y]) => VERSION_TILT.transformPoint(new Point(x, y)));
    for (const c of corners) {
      const sx = c.x + SHIP.x;
      const sy = c.y + SHIP.y;
      expect(sx).toBeGreaterThan(0);
      expect(sx).toBeLessThan(80);
      expect(sy).toBeGreaterThan(0);
      expect(sy).toBeLessThan(60);
    }
  });
});
