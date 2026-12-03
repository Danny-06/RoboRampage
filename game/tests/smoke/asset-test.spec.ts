import { expect, test } from '@playwright/test';
import { watchProblems } from './problems';

// The Phase 4 gate page (src/asset-test.ts): one clip from each SWF through the asset registry, played by the
// game loop, with its labels and named children checked.

interface Report {
  url: string;
  symbol: string | null;
  kind: string;
  totalFrames: number;
  labels: { clip: string; label: string; ok: boolean }[];
  named: { path: string; ok: boolean }[];
}
interface AssetTest {
  reports(): Report[];
  ticks(): number;
  errors(): number;
  frameOf(i: number): number;
}
declare const assetTest: AssetTest;

test('plays one clip from each SWF with its labels and named children, without errors', async ({ page }) => {
  // Headless Chrome draws WebGL in software: a few frames a second, so the loop runs slowly (MAX_CATCH_UP).
  test.setTimeout(90_000);
  const problems = watchProblems(page);

  await page.setViewportSize({ width: 1100, height: 700 });
  await page.goto('/asset-test.html');
  await expect(page.locator('body[data-ready="true"]')).toBeAttached({ timeout: 30_000 });

  const reports = await page.evaluate(() => assetTest.reports());
  expect(reports.map((r) => r.url)).toHaveLength(16);
  for (const r of reports) {
    if (r.url === 'assets/audio.swf') {
      expect(r.symbol).toBeNull(); // sounds only
      continue;
    }
    expect(r.kind, r.url).toBe('sprite');
    expect(r.totalFrames, r.url).toBeGreaterThan(0);
    expect(
      r.labels.filter((l) => !l.ok),
      r.url,
    ).toEqual([]);
    expect(
      r.named.filter((n) => !n.ok),
      r.url,
    ).toEqual([]);
  }
  const main = reports.find((r) => r.url === 'roborampage_original.swf')!;
  expect(main.symbol).toBe('assets.MainHud');
  expect(main.named.map((n) => n.path)).toContain('assets.MainHud.barEnergy');
  expect(main.labels.length).toBeGreaterThan(0);

  // The loop runs: ticks go on and a clip of several frames plays.
  const effects = reports.findIndex((r) => r.url === 'assets/effects.swf');
  const before = await page.evaluate((i) => [assetTest.ticks(), assetTest.frameOf(i)], effects);
  await expect
    .poll(() => page.evaluate((i) => [assetTest.ticks(), assetTest.frameOf(i)], effects), {
      timeout: 20_000,
    })
    .not.toEqual(before);
  const after = await page.evaluate(() => assetTest.ticks());
  expect(after).toBeGreaterThan(before[0]);

  expect(await page.evaluate(() => assetTest.errors())).toBe(0);
  expect(problems).toEqual([]);
});
