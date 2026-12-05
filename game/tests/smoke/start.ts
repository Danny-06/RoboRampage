import { expect, type Page } from '@playwright/test';

/**
 * The game page's start screen (index.html, src/main.ts): once the game has loaded, a click starts it, and its sound
 * with it. Tests that use the page press it first, as a player does.
 */
export async function pressStart(page: Page): Promise<void> {
  await expect(page.locator('body[data-ready="true"]')).toBeAttached({ timeout: 60_000 });
  await expect(page.locator('#loader .start')).toBeVisible();
  // The whole screen takes the click (the button pulses, so Playwright never finds it still).
  await page.locator('#loader').click({ position: { x: 10, y: 10 } });
  await expect(page.locator('#loader')).toHaveCount(0, { timeout: 5_000 });
}
