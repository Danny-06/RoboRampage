// flash.text.TextField: autoSize, from Adobe's ActionScript 3 reference ("CENTER: any resizing of a single line
// text field is equally distributed to both the right and left sides") and the reference recording (the HUD's
// "BAZOOKA ∞" bar, Phase 5). Glyph widths come from the browser, so these tests fake the measurement.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TextField } from '../../../src/flash/text/TextField';
import type { TextFormat } from '../../../src/flash/text/TextFormat';

/** Every character 10 px wide, 10 px high. */
type Measure = (text: string, fmt: TextFormat) => object;

function fakeMeasure(): void {
  const proto = TextField.prototype as unknown as { _measure: Measure };
  vi.spyOn(proto, '_measure').mockImplementation((text, fmt) => ({
    text,
    fmt,
    family: 'test',
    width: 10 * text.length,
    ascent: 8,
    descent: 2,
  }));
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('autoSize', () => {
  it('"center" moves x, so x and width read the new edges at once', () => {
    fakeMeasure();
    const t = new TextField();
    t.x = 100;
    t.width = 200;
    t.text = 'abcdef'; // 60 px of text + 2 px gutter on each side = 64
    t.autoSize = 'center';
    expect(t.width).toBe(64);
    expect(t.x).toBe(100 + (200 - 64) / 2);
  });

  it('keeps the moved position when set back to "none" (the PowerBar sequence)', () => {
    fakeMeasure();
    const t = new TextField();
    t.x = 100;
    t.width = 200;
    t.text = 'abcdef';
    t.autoSize = 'center';
    const right = t.x + t.width;
    t.autoSize = 'none';
    t.x = 90;
    t.width = 200;
    expect(right).toBe(100 + (200 + 64) / 2);
    expect([t.x, t.width]).toEqual([90, 200]);
  });

  it('"right" keeps the right edge, "left" the left edge', () => {
    fakeMeasure();
    const r = new TextField();
    r.x = 100;
    r.width = 200;
    r.text = 'ab';
    r.autoSize = 'right';
    expect(r.x + r.width).toBe(300);
    const l = new TextField();
    l.x = 100;
    l.width = 200;
    l.text = 'ab';
    l.autoSize = 'left';
    expect([l.x, l.width]).toEqual([100, 24]);
  });

  it('a scaled field moves by the scaled amount', () => {
    fakeMeasure();
    const t = new TextField();
    t.scaleX = 2;
    t.width = 400; // 200 in the field's own units
    t.text = 'abcdef';
    t.autoSize = 'center';
    expect(t.width).toBe(128);
    expect(t.x).toBe(((200 - 64) / 2) * 2);
  });
});
