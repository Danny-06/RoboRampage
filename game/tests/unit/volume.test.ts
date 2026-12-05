import { describe, expect, it } from 'vitest';
import { DEFAULT_VOLUME, gainForVolume } from '../../src/runtime/volume';

describe('page volume', () => {
  it('maps the slider to a squared gain, clamped to 0..1', () => {
    expect(gainForVolume(0)).toBe(0);
    expect(gainForVolume(50)).toBeCloseTo(0.25);
    expect(gainForVolume(100)).toBe(1);
    expect(gainForVolume(150)).toBe(1);
    expect(gainForVolume(-5)).toBe(0);
  });

  it('starts at half', () => {
    expect(DEFAULT_VOLUME).toBe(50);
  });
});
