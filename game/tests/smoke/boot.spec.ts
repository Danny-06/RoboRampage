import { expect, test, type Locator } from '@playwright/test';

/** Position and size of an element on the page, rounded to whole pixels. */
async function roundedBox(locator: Locator): Promise<number[] | null> {
  const box = await locator.boundingBox();
  return box ? [box.x, box.y, box.width, box.height].map(Math.round) : null;
}

test('boots with a 600x600 stage that fits the window, without errors', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      problems.push(`console ${message.type()}: ${message.text()}`);
    }
  });
  page.on('pageerror', (error) => problems.push(`uncaught error: ${error.message}`));
  page.on('requestfailed', (request) => problems.push(`request failed: ${request.url()}`));
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`HTTP ${response.status()}: ${response.url()}`);
  });

  await page.setViewportSize({ width: 900, height: 700 });
  await page.goto('/');

  const stage = page.locator('canvas#stage');
  await expect(stage).toBeVisible();

  // The drawing surface keeps the original stage size whatever the window size is.
  const surface = await stage.evaluate((canvas: HTMLCanvasElement) => [canvas.width, canvas.height]);
  expect(surface).toEqual([600, 600]);

  // 900x700 window: the stage is shown at 700x700, centred sideways.
  await expect.poll(() => roundedBox(stage)).toEqual([100, 0, 700, 700]);

  // Resizing the window refits it. 300x400 window: 300x300, centred vertically.
  await page.setViewportSize({ width: 300, height: 400 });
  await expect.poll(() => roundedBox(stage)).toEqual([0, 50, 300, 300]);

  expect(problems).toEqual([]);
});
