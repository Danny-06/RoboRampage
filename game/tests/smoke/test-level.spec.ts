import { expect, test, type Page } from '@playwright/test';
import { watchProblems } from './problems';

// The test level (docs/test-level.md): the game with a debug panel. A game started from the panel, with waves off
// and god mode on, takes an enemy of each kind and every weapon at level 4 without errors.

const state = (page: Page) => page.locator('#panel .live').first();

test('starts a game from the panel and spawns each enemy, without errors', async ({ page }) => {
  // Headless Chrome is slow to draw; a game takes some seconds to start.
  test.setTimeout(120_000);
  const problems = watchProblems(page);

  await page.setViewportSize({ width: 1100, height: 700 });
  await page.goto('/test-level.html');
  await expect(page.locator('body[data-ready="true"]')).toBeAttached({ timeout: 30_000 });
  await expect(state(page)).toContainText('on the menus');

  await page.getByRole('button', { name: 'Start game' }).click();
  await expect(state(page)).toContainText('in game', { timeout: 60_000 });

  await page.getByRole('button', { name: 'All weapons to level 4' }).click();
  await expect(page.locator('#panel .row', { hasText: 'Tazer' }).locator('.live')).toContainText('level 4');

  const kind = page.locator('#panel select').first();
  const spawn = page.getByRole('button', { name: 'Spawn', exact: true });
  for (const actor of ['InsaneSaw', 'CrazyGun', 'Blimp', 'DroneBopper', 'Boss']) {
    await kind.selectOption(actor);
    await spawn.click();
  }
  const actors = page.locator('#panel details', { hasText: 'Actors and errors' }).locator('.live');
  await expect(actors).toContainText('BossActor', { timeout: 30_000 });
  await expect(actors).toContainText('InsaneSaw');

  // The enemy labels: one over each enemy on the stage. The View section starts folded.
  await page.locator('#panel summary', { hasText: 'View' }).click();
  await page.locator('#panel label.switch', { hasText: 'enemy health and level' }).click();
  const labels = page.locator('canvas[data-layer="enemy-labels"]');
  await expect(labels).toBeVisible();
  await expect.poll(async () => Number(await labels.getAttribute('data-labels'))).toBeGreaterThan(0);

  await page.getByRole('button', { name: 'Destroy all enemies' }).click();
  await expect(actors).not.toContainText('BossActor', { timeout: 30_000 });

  await expect(page.locator('#panel ol.errors')).toHaveText(/^0 errors/);
  expect(problems).toEqual([]);
});

test('takes input only while the stage has the focus; the infinite jetpack keeps its fuel', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const problems = watchProblems(page);

  await page.setViewportSize({ width: 1100, height: 700 });
  await page.goto('/test-level.html');
  await expect(page.locator('body[data-ready="true"]')).toBeAttached({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Start game' }).click();
  await expect(state(page)).toContainText('in game', { timeout: 60_000 });

  const stage = page.locator('#stage');
  const robome = page
    .locator('#panel details')
    .filter({ has: page.locator('summary', { hasText: /^RoboMe$/ }) })
    .locator('.live');
  const fuel = async () => Number(/jetpack (\d+)%/.exec((await robome.textContent()) ?? '')?.[1]);
  await expect(robome).toContainText('jetpack 100%');

  // Not focused: holding Up (jump, then the jetpack) does nothing.
  await expect(stage).toHaveAttribute('data-focused', 'false');
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(1500);
  expect(await fuel()).toBe(100);
  await page.keyboard.up('ArrowUp');

  // A click on the stage gives it the focus; then Up burns the jetpack's fuel.
  await stage.click({ position: { x: 300, y: 300 } });
  await expect(stage).toHaveAttribute('data-focused', 'true');
  await page.keyboard.down('ArrowUp');
  await expect.poll(fuel, { timeout: 10_000 }).toBeLessThan(100);
  await page.keyboard.up('ArrowUp');

  // A switch used while playing hands the focus back to the stage.
  await page.locator('#panel label.switch', { hasText: 'infinite jetpack' }).click();
  await expect(stage).toHaveAttribute('data-focused', 'true');
  await expect(robome).toContainText('jetpack 100%');
  await page.keyboard.down('ArrowUp');
  for (let i = 0; i < 6; i++) {
    await page.waitForTimeout(250);
    expect(await fuel()).toBe(100);
  }
  await page.keyboard.up('ArrowUp');

  // A click elsewhere on the page takes the focus away.
  await page.locator('#panel h2').click();
  await expect(stage).toHaveAttribute('data-focused', 'false');

  await expect(page.locator('#panel ol.errors')).toHaveText(/^0 errors/);
  expect(problems).toEqual([]);
});
