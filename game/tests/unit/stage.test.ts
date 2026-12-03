import { describe, expect, it } from 'vitest';
import { STAGE_HEIGHT, STAGE_WIDTH, fitStage } from '../../src/stage';

describe('fitStage', () => {
  it('uses the size of the original Flash stage', () => {
    expect([STAGE_WIDTH, STAGE_HEIGHT]).toEqual([600, 600]);
  });

  it('shows the stage at its own size in a window of that size', () => {
    expect(fitStage(600, 600)).toEqual({ scale: 1, width: 600, height: 600, left: 0, top: 0 });
  });

  it('enlarges the stage and centres it sideways in a wide window', () => {
    const fit = fitStage(1920, 1080);
    expect(fit.scale).toBeCloseTo(1.8, 9);
    expect(fit.width).toBeCloseTo(1080, 6);
    expect(fit.height).toBeCloseTo(1080, 6);
    expect(fit.left).toBeCloseTo(420, 6);
    expect(fit.top).toBeCloseTo(0, 6);
  });

  it('centres the stage vertically in a tall window', () => {
    const fit = fitStage(600, 1000);
    expect(fit.scale).toBeCloseTo(1, 9);
    expect(fit.left).toBeCloseTo(0, 6);
    expect(fit.top).toBeCloseTo(200, 6);
  });

  it('shrinks the stage in a window smaller than the stage', () => {
    const fit = fitStage(300, 400);
    expect(fit.scale).toBeCloseTo(0.5, 9);
    expect(fit.width).toBeCloseTo(300, 6);
    expect(fit.height).toBeCloseTo(300, 6);
    expect(fit.left).toBeCloseTo(0, 6);
    expect(fit.top).toBeCloseTo(50, 6);
  });

  it('never returns a negative size', () => {
    expect(fitStage(0, 0).width).toBe(0);
    expect(fitStage(-50, 400).scale).toBe(0);
  });
});
