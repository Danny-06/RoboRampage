import { expect, test } from '@playwright/test';
import { watchProblems } from './problems';
import { pressStart } from './start';

// The page's additions (docs/deviations.md DV7, DV8): the main menu's DEBUG LEVEL and SETTINGS in place of the
// portal buttons, cheat mode kept in the settings, and no scores from the test level. Each test has its own
// browser storage.

test('the menu links the game page and the test level, and keeps cheat mode in the settings', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const problems = watchProblems(page);

  await page.setViewportSize({ width: 900, height: 700 });
  await page.goto('/');
  await pressStart(page);
  const settings = page.getByRole('button', { name: 'SETTINGS' });
  await expect(settings).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('button', { name: 'DEBUG LEVEL' })).toBeVisible();
  const badge = page.locator('#rr-extras .badge');
  await expect(badge).toBeHidden();

  // Cheat mode: on in the settings, the badge shows on the menu, and it is still on after a reload.
  await settings.click();
  const box = page.getByRole('dialog', { name: 'Settings' });
  await box.locator('label.switch', { hasText: 'Cheat mode' }).click();
  await box.getByRole('button', { name: 'CLOSE' }).click();
  await expect(box).toBeHidden();
  await expect(badge).toBeVisible();
  await expect(badge).toContainText('CHEATS ON');
  expect(await page.evaluate(() => localStorage.getItem('roborampage:settings'))).toBe(
    JSON.stringify({ hideMiniclip: false, cheats: true }),
  );
  await page.reload();
  await pressStart(page);
  await expect(badge).toBeVisible({ timeout: 30_000 });

  // DEBUG LEVEL opens the test level; its menu's NORMAL GAME comes back.
  await page.getByRole('button', { name: 'DEBUG LEVEL' }).click();
  await expect(page).toHaveURL(/\/test-level\.html$/);
  await expect(page.locator('body[data-ready="true"]')).toBeAttached({ timeout: 30_000 });
  await page.getByRole('button', { name: 'NORMAL GAME' }).click({ timeout: 30_000 });
  await expect(page).toHaveURL(/\/$/);

  // Leaving a page cuts off the sounds it was still downloading; nothing else may go wrong.
  expect(problems.filter((p) => !p.startsWith('request failed (net::ERR_ABORTED)'))).toEqual([]);
});

test('a game on the test level saves no score', async ({ page }) => {
  test.setTimeout(120_000);
  const problems = watchProblems(page);

  await page.setViewportSize({ width: 1100, height: 700 });
  await page.goto('/test-level.html');
  await expect(page.locator('body[data-ready="true"]')).toBeAttached({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Start game' }).click();
  await expect(page.locator('#panel .live').first()).toContainText('in game', { timeout: 60_000 });
  await expect(page.locator('#rr-extras .badge')).toContainText('TEST LEVEL');

  await page.getByRole('button', { name: 'Game over' }).click();
  const scores = page.locator('#highscore-box');
  await expect(scores).toBeVisible({ timeout: 60_000 });
  await expect(scores).toContainText('NO SCORE SAVED: TEST LEVEL');
  await expect(scores.locator('input')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('roborampage:highscores'))).toBeNull();

  expect(problems).toEqual([]);
});

test('in cheat mode, a game has the CHEATS button and menu', async ({ page }) => {
  test.setTimeout(120_000);
  const problems = watchProblems(page);
  await page.addInitScript(() =>
    localStorage.setItem('roborampage:settings', JSON.stringify({ hideMiniclip: true, cheats: true })),
  );

  await page.setViewportSize({ width: 900, height: 700 });
  await page.goto('/');
  await pressStart(page);
  await expect(page.getByRole('button', { name: 'SETTINGS' })).toBeVisible({ timeout: 30_000 });

  // PLAY on the menu's art (stage pixels 308, 471), on the 700-pixel stage of a 900x700 window.
  const scale = 700 / 600;
  await page.locator('canvas#stage').click({ position: { x: 308 * scale, y: 471 * scale } });
  const cheats = page.getByRole('button', { name: 'CHEATS', exact: true });
  await expect(cheats).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('#rr-extras .badge')).toContainText('CHEATS ON');

  await cheats.click();
  const menu = page.getByRole('dialog', { name: 'Cheats' });
  await expect(menu).toBeVisible();
  await menu.locator('label.switch', { hasText: 'God mode' }).click();
  await expect(menu.locator('label.switch', { hasText: 'God mode' }).locator('input')).toBeChecked();
  // Every label fits inside its button and every control inside the menu (the HUD font is wide).
  const overflow = await menu.evaluate((panel) => {
    const box = panel.getBoundingClientRect();
    return [...panel.querySelectorAll('button, label')]
      .filter((e) => {
        const r = e.getBoundingClientRect();
        return e.scrollWidth > e.clientWidth + 1 || r.right > box.right + 0.5 || r.left < box.left - 0.5;
      })
      .map((e) => e.textContent);
  });
  expect(overflow).toEqual([]);
  await menu.getByRole('button', { name: 'Fill health' }).click();
  await menu.getByRole('button', { name: 'Max weapons' }).click();
  await menu.getByRole('button', { name: 'Close' }).click();
  await expect(menu).toBeHidden();

  // The menu pauses the game; resuming it from the game's PAUSED screen (a click on the stage) closes the menu.
  await cheats.click();
  await expect(menu).toBeVisible();
  await page.locator('canvas#stage').click({ position: { x: 300 * scale, y: 250 * scale } });
  await expect(menu).toBeHidden();

  expect(problems).toEqual([]);
});

test('a slow connection shows the loading indicator until the game is ready', async ({ page }) => {
  test.setTimeout(120_000);
  const problems = watchProblems(page);
  // Every request waits a little, as on a slow connection.
  await page.route('**/*', async (route) => {
    await new Promise((r) => setTimeout(r, 120));
    await route.continue();
  });
  await page.setViewportSize({ width: 900, height: 700 });
  await page.goto('/');
  const loader = page.locator('#loader');
  await expect(loader).toBeVisible();
  await expect(loader).toContainText('Loading');
  await expect(page.locator('body[data-ready="true"]')).toBeAttached({ timeout: 90_000 });
  // Loaded: the indicator is now the start screen, and a click starts the game.
  await expect(loader.locator('.start')).toBeVisible();
  await expect(loader).toContainText('first click');
  await pressStart(page);
  expect(problems).toEqual([]);
});

test('if the game data cannot be loaded, the indicator says so', async ({ page }) => {
  test.setTimeout(60_000);
  await page.route('**/roborampage_original/roborampage_original.json', (route) =>
    route.fulfill({ status: 404 }),
  );
  await page.goto('/');
  await expect(page.locator('#loader.failed')).toContainText('could not be loaded', { timeout: 30_000 });
});

test('MAIN MENU on the pause screen goes back to the menu', async ({ page }) => {
  test.setTimeout(120_000);
  const problems = watchProblems(page);
  await page.setViewportSize({ width: 900, height: 700 });
  await page.goto('/');
  await pressStart(page);
  await expect(page.getByRole('button', { name: 'SETTINGS' })).toBeVisible({ timeout: 30_000 });
  const scale = 700 / 600;
  await page.locator('canvas#stage').click({ position: { x: 308 * scale, y: 471 * scale } });
  const quit = page.getByRole('button', { name: 'MAIN MENU' });
  // The game is running once its HUD is up; P pauses it.
  await expect(page.getByRole('button', { name: 'SETTINGS' })).toBeHidden({ timeout: 60_000 });
  await page.waitForTimeout(3000);
  await expect(quit).toBeHidden();
  await page.keyboard.press('p');
  await expect(quit).toBeVisible({ timeout: 10_000 });
  await quit.click();
  await expect(page.getByRole('button', { name: 'SETTINGS' })).toBeVisible({ timeout: 10_000 });
  await expect(quit).toBeHidden();
  // The game left nothing behind: a window switch and P do nothing on the menu.
  await page.keyboard.press('p');
  await page.waitForTimeout(1000);
  expect(problems).toEqual([]);
});

test('the page has link previews, and their picture is served', async ({ page, request }) => {
  await page.goto('/');
  const image = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(image).toBe('https://danny-06.github.io/RoboRampage/social-preview.png');
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
  const res = await request.get('/social-preview.png');
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('image/png');
});

test('a key press on the start screen starts the game and does not reach it', async ({ page }) => {
  test.setTimeout(60_000);
  const problems = watchProblems(page);
  await page.goto('/');
  await expect(page.locator('#loader .start')).toBeVisible({ timeout: 60_000 });
  await page.keyboard.press('Space');
  await expect(page.locator('#loader')).toHaveCount(0, { timeout: 5_000 });
  await expect(page.getByRole('button', { name: 'SETTINGS' })).toBeVisible({ timeout: 30_000 });
  expect(problems).toEqual([]);
});
