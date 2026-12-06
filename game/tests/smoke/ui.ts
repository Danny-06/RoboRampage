import { expect, type Page } from '@playwright/test';

// The page's additions are drawn in the game (src/ui), so the tests find them through `window.__rrUi`, which lists
// each named widget with its text and stage rectangle, and click the canvas there.

export interface UiWidget {
  name: string;
  text: string;
  visible: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  state?: unknown;
}

const STAGE = 600;

export async function uiWidget(page: Page, name: string): Promise<UiWidget | null> {
  return page.evaluate((n) => {
    const ui = (window as unknown as { __rrUi?: { widgets(): UiWidget[] } }).__rrUi;
    return ui?.widgets().find((w) => w.name === n) ?? null;
  }, name);
}

/** Waits until the widget is shown (or hidden). */
export async function expectUi(page: Page, name: string, visible = true, timeout = 30_000): Promise<void> {
  await expect
    .poll(async () => (await uiWidget(page, name))?.visible ?? false, { timeout, message: `${name} visible` })
    .toBe(visible);
}

/** Waits until the widget's state (a switch's on/off) is `value`: the game handles a click at its next tick. */
export async function expectUiState(
  page: Page,
  name: string,
  value: unknown,
  timeout = 10_000,
): Promise<void> {
  await expect
    .poll(async () => (await uiWidget(page, name))?.state, { timeout, message: `${name} state` })
    .toBe(value);
}

/** The widget's text, once it is shown. */
export async function uiText(page: Page, name: string): Promise<string> {
  await expectUi(page, name);
  return (await uiWidget(page, name))!.text;
}

/** Clicks the middle of a shown widget on the canvas. */
export async function clickUi(page: Page, name: string): Promise<void> {
  await expectUi(page, name);
  const w = (await uiWidget(page, name))!;
  const box = (await page.locator('canvas#stage').boundingBox())!;
  const k = box.width / STAGE;
  await page.mouse.click(box.x + (w.x + w.width / 2) * k, box.y + (w.y + w.height / 2) * k);
}

/** Clicks the canvas at a point in stage pixels. */
export async function clickStage(page: Page, x: number, y: number): Promise<void> {
  const box = (await page.locator('canvas#stage').boundingBox())!;
  const k = box.width / STAGE;
  await page.mouse.click(box.x + x * k, box.y + y * k);
}
