import { expect, test } from '@playwright/test';
import { watchProblems } from './problems';
import { pressStart } from './start';
import { clickStage, clickUi, expectUi, expectUiState, uiText, uiWidget } from './ui';

// The page's additions (docs/deviations.md DV6 to DV10), drawn in the game: the main menu's DEBUG LEVEL and
// SETTINGS on the portal buttons, cheat mode kept in the settings, the cheat menu, MAIN MENU on the pause screen,
// the high-score box, and no scores from the test level. They are found through window.__rrUi (ui.ts). Each test
// has its own browser storage.

test('the menu links the game page and the test level, and keeps cheat mode in the settings', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const problems = watchProblems(page);

  await page.setViewportSize({ width: 900, height: 700 });
  await page.goto('/');
  await pressStart(page);
  await expectUi(page, 'menu:settings');
  expect(await uiText(page, 'menu:other-page')).toBe('DEBUG LEVEL');
  // The taken-over portal buttons hold only their art and the new label in every state: up, over and pressed
  // (the pressed state once kept the old label, as its art has one layer fewer).
  for (const name of ['menu:other-page', 'menu:settings']) {
    expect((await uiWidget(page, name))?.state, name).toEqual([['TextField'], ['TextField'], ['TextField']]);
  }
  await expectUi(page, 'badge', false);

  // Cheat mode: on in the settings, the badge shows on the menu, and it is still on after a reload.
  await clickUi(page, 'menu:settings');
  await expectUi(page, 'settings');
  await expectUiState(page, 'settings:cheat-mode', false);
  await clickUi(page, 'settings:cheat-mode');
  await expectUiState(page, 'settings:cheat-mode', true);
  await clickUi(page, 'settings:close');
  await expectUi(page, 'settings', false);
  expect(await uiText(page, 'badge')).toContain('CHEATS ON');
  expect(await page.evaluate(() => localStorage.getItem('roborampage:settings'))).toBe(
    JSON.stringify({ hideMiniclip: false, cheats: true }),
  );
  await page.reload();
  await pressStart(page);
  await expectUi(page, 'badge');

  // A click outside the settings box closes it, and reaches nothing under it.
  await clickUi(page, 'menu:settings');
  await expectUi(page, 'settings');
  await clickStage(page, 40, 300);
  await expectUi(page, 'settings', false);
  await expectUi(page, 'menu:settings');

  // DEBUG LEVEL opens the test level; its menu's NORMAL GAME comes back. The test level takes clicks once its stage
  // has the focus.
  await clickUi(page, 'menu:other-page');
  await expect(page).toHaveURL(/\/test-level\.html$/);
  await expect(page.locator('body[data-ready="true"]')).toBeAttached({ timeout: 30_000 });
  expect(await uiText(page, 'menu:other-page')).toBe('NORMAL GAME');
  await page.locator('canvas#stage').focus();
  await clickUi(page, 'menu:other-page');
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
  expect(await uiText(page, 'badge')).toContain('TEST LEVEL');

  await page.getByRole('button', { name: 'Game over' }).click();
  await expectUi(page, 'highscores', true, 60_000);
  expect(await uiText(page, 'highscores:notice')).toBe('NO SCORE SAVED: TEST LEVEL');
  await expect(page.locator('[data-ui-input]')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('roborampage:highscores'))).toBeNull();

  expect(problems).toEqual([]);
});

test('the high-score box takes a name typed in the game', async ({ page }) => {
  test.setTimeout(120_000);
  const problems = watchProblems(page);

  await page.setViewportSize({ width: 1100, height: 700 });
  await page.goto('/test-level.html');
  await expect(page.locator('body[data-ready="true"]')).toBeAttached({ timeout: 30_000 });
  await expectUi(page, 'menu:settings');
  // The panel's save box: the score, a name field with the focus, SAVE.
  await page.getByRole('button', { name: 'Save-score box' }).click();
  await expectUi(page, 'highscores:name');
  const input = page.locator('[data-ui-input="name"]');
  await expect(input).toBeFocused();
  await page.keyboard.type('Robo Fan');
  await expect.poll(async () => (await uiWidget(page, 'highscores:name'))?.text).toBe('Robo Fan');
  // The keys stayed in the field: the game's menu is still there and nothing changed under it.
  await expectUi(page, 'menu:settings');
  await clickUi(page, 'highscores:save');
  await expectUi(page, 'highscores:close');
  await expect(input).toHaveCount(0);
  expect(await uiText(page, 'highscores')).toContain('Robo Fan');
  const saved = await page.evaluate(
    () => JSON.parse(localStorage.getItem('roborampage:highscores') ?? '[]') as { name: string }[],
  );
  expect(saved).toHaveLength(1);
  expect(saved[0].name).toBe('Robo Fan');
  await page.keyboard.press('Escape');
  await expectUi(page, 'highscores', false);

  expect(problems).toEqual([]);
});

test('the high-score box has an awards tab with the awards earned', async ({ page }) => {
  test.setTimeout(120_000);
  const problems = watchProblems(page);
  await page.addInitScript(() =>
    localStorage.setItem(
      'roborampage:awards',
      JSON.stringify({ '538': '2026-12-01T10:00:00.000Z', '534': '2026-12-02T10:00:00.000Z' }),
    ),
  );
  await page.setViewportSize({ width: 900, height: 700 });
  await page.goto('/');
  await pressStart(page);
  await expectUi(page, 'menu:settings');
  // HIGH SCORES on the menu's art (stage pixels 136, 535).
  await clickStage(page, 136, 535);
  await expectUi(page, 'highscores:tab-awards');
  expect(await uiText(page, 'highscores:tab-awards')).toBe('AWARDS 2/12');
  await clickUi(page, 'highscores:tab-awards');
  await expectUi(page, 'highscores:awards');
  const list = await uiText(page, 'highscores:awards');
  for (const name of ['ROBOCITY', 'TRIPLE KILL', 'BIG WRECKAGE', 'CLOSE CALL']) expect(list).toContain(name);
  expect(list).toContain('Destroy a boss.');
  // Back to the scores; CLOSE goes back to the menu.
  await clickUi(page, 'highscores:tab-scores');
  await expectUi(page, 'highscores:awards', false);
  await clickUi(page, 'highscores:close');
  await expectUi(page, 'highscores', false);
  await expectUi(page, 'menu:settings');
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
  await expectUi(page, 'menu:settings');

  // PLAY on the menu's art (stage pixels 308, 471).
  await clickStage(page, 308, 471);
  await expectUi(page, 'cheats-button', true, 60_000);
  expect(await uiText(page, 'badge')).toContain('CHEATS ON');

  await clickUi(page, 'cheats-button');
  await expectUi(page, 'cheats');
  await clickUi(page, 'cheats:god-mode');
  await expectUiState(page, 'cheats:god-mode', true);
  // Every control lies inside the menu.
  const menu = (await uiWidget(page, 'cheats'))!;
  const names = ['god-mode', 'endless-ammo', 'infinite-jetpack', 'fill-health', 'max-weapons', 'close'];
  for (const n of names) {
    const w = (await uiWidget(page, `cheats:${n}`))!;
    expect(w.visible, n).toBe(true);
    expect(w.x >= menu.x && w.x + w.width <= menu.x + menu.width + 0.5, n).toBe(true);
    expect(w.y >= menu.y && w.y + w.height <= menu.y + menu.height + 0.5, n).toBe(true);
  }
  await clickUi(page, 'cheats:fill-health');
  await clickUi(page, 'cheats:max-weapons');
  await clickUi(page, 'cheats:close');
  await expectUi(page, 'cheats', false);

  // The menu pauses the game; resuming it from the game's PAUSED screen (a click on the stage) closes the menu.
  await clickUi(page, 'cheats-button');
  await expectUi(page, 'cheats');
  await clickStage(page, 300, 250);
  await expectUi(page, 'cheats', false);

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
  await expectUi(page, 'menu:settings');
  await clickStage(page, 308, 471);
  // The game is running once the menu has gone; P pauses it.
  await expectUi(page, 'menu:settings', false, 60_000);
  await page.waitForTimeout(3000);
  await expectUi(page, 'quit', false);
  await page.keyboard.press('p');
  await expectUi(page, 'quit', true, 10_000);
  await clickUi(page, 'quit');
  await expectUi(page, 'menu:settings', true, 10_000);
  await expectUi(page, 'quit', false);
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
  await expectUi(page, 'menu:settings');
  expect(problems).toEqual([]);
});
